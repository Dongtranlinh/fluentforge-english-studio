import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { usePlatform } from '../../core/PlatformContext';
import {
  getDomainRecords,
  listOutboxEntries,
  putDomainRecord,
  putDomainRecordsBulk,
  softDeleteDomainRecord,
} from '../../engines/knowledge/db';
import { syncKnowledgeDomain } from '../../engines/knowledge/syncEngine';
import {
  KbBacklinkSummary,
  KbExamAnswerDraft,
  KbExamConfig,
  KbExamResultSummary,
  KbExamSession,
  KbExercise,
  KbLesson,
  KbReference,
  KbTopic,
  KbUserProgress,
  KbValuationApproach,
} from '../../engines/knowledge/types';
import {
  createValuationSeedData,
  VALUATION_DOMAIN_ID,
  ValuationTabGroup,
} from './taxonomySeed';
import { LegalFullTextEntry, resolveLegalFullText } from './legalFullTextRegistry';

export type CrudEditorTarget =
  | {
      kind: 'reference';
      item?: KbReference;
      presetCode?: string;
      presetGroup?: 'law' | 'foundation';
      presetRefType?: KbReference['refType'];
      presetTags?: string[];
    }
  | { kind: 'lesson'; item?: KbLesson; presetTopicSlug: string; presetApproach?: KbValuationApproach }
  | { kind: 'exercise'; item?: KbExercise; presetTopicSlug: string; presetApproach?: KbValuationApproach };

interface ValuationContextValue {
  ready: boolean;
  activeTabGroup: ValuationTabGroup;
  setActiveTabGroup: (group: ValuationTabGroup) => void;
  activeTopicSlug: string;
  setActiveTopicSlug: (slug: string) => void;
  jumpToTopic: (topicSlug: string) => void;
  topics: KbTopic[];
  references: KbReference[];
  lessons: KbLesson[];
  exercises: KbExercise[];
  progressMap: Map<string, KbUserProgress>;
  examSessions: KbExamSession[];
  referenceMap: Map<string, KbReference>;
  backlinkMap: Map<string, KbBacklinkSummary>;
  openQuickRef: (codes: string[], initialCode?: string) => void;
  closeQuickRef: () => void;
  drawerState: { isOpen: boolean; codes: string[]; activeCode?: string };
  crudTarget: CrudEditorTarget | null;
  openCrudEditor: (target: CrudEditorTarget) => void;
  closeCrudEditor: () => void;
  fullDocEntry: LegalFullTextEntry | null;
  openFullLegalDoc: (ref: Pick<KbReference, 'refType' | 'docNumber' | 'code'>) => void;
  closeFullLegalDoc: () => void;
  sidebarNavHost: HTMLElement | null;
  setSidebarNavHost: (el: HTMLElement | null) => void;
  isSearchOpen: boolean;
  setIsSearchOpen: (open: boolean) => void;
  isImportOpen: boolean;
  setIsImportOpen: (open: boolean) => void;
  saveReference: (input: Omit<KbReference, 'id' | 'domainId' | 'isSeed' | 'createdAt' | 'updatedAt'> & { id?: string }) => Promise<void>;
  deleteReference: (id: string) => Promise<void>;
  saveLesson: (input: Omit<KbLesson, 'id' | 'domainId' | 'isSeed' | 'createdAt' | 'updatedAt'> & { id?: string }) => Promise<void>;
  deleteLesson: (id: string) => Promise<void>;
  saveExercise: (input: Omit<KbExercise, 'id' | 'domainId' | 'isSeed' | 'createdAt' | 'updatedAt'> & { id?: string }) => Promise<void>;
  deleteExercise: (id: string) => Promise<void>;
  recordMcqAttempt: (exerciseId: string, selectedOption: string, isCorrect: boolean) => Promise<void>;
  toggleManualMark: (exerciseId: string) => Promise<void>;
  saveExerciseNote: (exerciseId: string, personalNote: string) => Promise<void>;
  importBatchRecords: (batch: {
    references: KbReference[];
    lessons: KbLesson[];
    exercises: KbExercise[];
  }) => Promise<void>;
  startMockExam: (config: KbExamConfig, questionIds: string[], title: string) => Promise<KbExamSession>;
  updateMockExamDraft: (sessionId: string, answersJson: Record<string, KbExamAnswerDraft>) => Promise<void>;
  submitMockExam: (sessionId: string, answersJson: Record<string, KbExamAnswerDraft>) => Promise<KbExamSession | null>;
  deleteExamSession: (sessionId: string) => Promise<void>;
  syncCloudNow: (forceFull?: boolean) => Promise<void>;
}

const ValuationContext = createContext<ValuationContextValue | null>(null);

function makeKbId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

function mergeSeedRecords<
  T extends { id: string; isSeed: boolean; updatedAt: string; deletedAt?: string | null }
>(
  existingList: T[],
  seedList: T[],
  uniqueKey?: (item: T) => string
): { toPersist: T[]; mergedAll: T[] } {
  const byId = new Map(existingList.map((item) => [item.id, item]));
  const existingKeys = uniqueKey ? new Set(existingList.map(uniqueKey)) : null;
  const toPersist: T[] = [];

  for (const seedItem of seedList) {
    const existing = byId.get(seedItem.id);
    if (!existing) {
      if (existingKeys && uniqueKey && existingKeys.has(uniqueKey(seedItem))) {
        continue;
      }
      toPersist.push(seedItem);
      byId.set(seedItem.id, seedItem);
      if (existingKeys && uniqueKey) existingKeys.add(uniqueKey(seedItem));
    } else if (existing.isSeed && !existing.deletedAt && existing.updatedAt < seedItem.updatedAt) {
      toPersist.push(seedItem);
      byId.set(seedItem.id, seedItem);
    }
  }

  return { toPersist, mergedAll: Array.from(byId.values()) };
}

export const ValuationProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { supabase, user, reportDomainSync } = usePlatform();

  const [ready, setReady] = useState(false);
  const [activeTabGroup, setActiveTabGroupState] = useState<ValuationTabGroup>('law');
  const [activeTopicSlug, setActiveTopicSlug] = useState<string>('luat-tra-cuu');

  const [topics, setTopics] = useState<KbTopic[]>([]);
  const [references, setReferences] = useState<KbReference[]>([]);
  const [lessons, setLessons] = useState<KbLesson[]>([]);
  const [exercises, setExercises] = useState<KbExercise[]>([]);
  const [userProgressList, setUserProgressList] = useState<KbUserProgress[]>([]);
  const [examSessions, setExamSessions] = useState<KbExamSession[]>([]);

  const [drawerState, setDrawerState] = useState<{
    isOpen: boolean;
    codes: string[];
    activeCode?: string;
  }>({ isOpen: false, codes: [] });
  const [crudTarget, setCrudTarget] = useState<CrudEditorTarget | null>(null);
  const [fullDocEntry, setFullDocEntry] = useState<LegalFullTextEntry | null>(null);
  const [sidebarNavHost, setSidebarNavHost] = useState<HTMLElement | null>(null);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isImportOpen, setIsImportOpen] = useState(false);

  const syncBusyRef = useRef(false);
  const syncTimerRef = useRef<number | null>(null);

  const reloadFromIndexedDb = useCallback(async () => {
    const [tAll, rAll, lAll, eAll, pAll, sAll] = await Promise.all([
      getDomainRecords<KbTopic>('topics', VALUATION_DOMAIN_ID, true),
      getDomainRecords<KbReference>('references', VALUATION_DOMAIN_ID, true),
      getDomainRecords<KbLesson>('lessons', VALUATION_DOMAIN_ID, true),
      getDomainRecords<KbExercise>('exercises', VALUATION_DOMAIN_ID, true),
      getDomainRecords<KbUserProgress>('user_progress', VALUATION_DOMAIN_ID, true),
      getDomainRecords<KbExamSession>('exam_sessions', VALUATION_DOMAIN_ID, true),
    ]);

    // Ensure missing or upgraded seed records exist without overwriting deleted or user-edited ones
    const seed = createValuationSeedData();
    const topicMerge = mergeSeedRecords(tAll, seed.topics, (x) => x.slug);
    const refMerge = mergeSeedRecords(rAll, seed.references, (x) => x.code);
    const lessonMerge = mergeSeedRecords(lAll, seed.lessons);
    const exerciseMerge = mergeSeedRecords(eAll, seed.exercises);

    if (
      topicMerge.toPersist.length > 0 ||
      refMerge.toPersist.length > 0 ||
      lessonMerge.toPersist.length > 0 ||
      exerciseMerge.toPersist.length > 0
    ) {
      await Promise.all([
        putDomainRecordsBulk('topics', topicMerge.toPersist, { enqueueSync: false }),
        putDomainRecordsBulk('references', refMerge.toPersist, { enqueueSync: false }),
        putDomainRecordsBulk('lessons', lessonMerge.toPersist, { enqueueSync: false }),
        putDomainRecordsBulk('exercises', exerciseMerge.toPersist, { enqueueSync: false }),
      ]);
    }

    const activeTopics = topicMerge.mergedAll
      .filter((x) => !x.deletedAt && x.slug !== 'luat-chuan-muc-tiep-can')
      .sort((a, b) => a.sortOrder - b.sortOrder);
    const activeRefs = refMerge.mergedAll
      .filter((x) => !x.deletedAt)
      .sort((a, b) => a.sortOrder - b.sortOrder);
    const activeLessons = lessonMerge.mergedAll
      .filter((x) => !x.deletedAt)
      .sort((a, b) => a.sortOrder - b.sortOrder);
    const activeExercises = exerciseMerge.mergedAll
      .filter((x) => !x.deletedAt)
      .sort((a, b) => a.sortOrder - b.sortOrder);

    setTopics(activeTopics);
    setReferences(activeRefs);
    setLessons(activeLessons);
    setExercises(activeExercises);
    setUserProgressList(pAll.filter((x) => !x.deletedAt));
    setExamSessions(
      sAll
        .filter((x) => !x.deletedAt)
        .sort((a, b) => b.startedAt.localeCompare(a.startedAt))
    );
    setReady(true);
  }, []);

  useEffect(() => {
    void reloadFromIndexedDb();
  }, [reloadFromIndexedDb]);

  // Global Ctrl+K shortcut for instant academic lookup inside Valuation
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsSearchOpen(true);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const syncCloudNow = useCallback(
    async (forceFull = false) => {
      if (!supabase || !user) {
        const outbox = await listOutboxEntries(VALUATION_DOMAIN_ID);
        reportDomainSync({
          domainId: 'valuation',
          mode: 'local',
          isSyncing: false,
          lastSyncedAt: null,
          pendingOutboxCount: outbox.length,
          error: null,
        });
        return;
      }
      if (syncBusyRef.current) return;
      syncBusyRef.current = true;
      reportDomainSync({
        domainId: 'valuation',
        mode: 'cloud',
        isSyncing: true,
        lastSyncedAt: null,
        error: null,
      });

      try {
        const res = await syncKnowledgeDomain({
          supabase,
          userId: user.id,
          domainId: VALUATION_DOMAIN_ID,
          forceFullResync: forceFull,
        });
        if (res.pulledCount > 0) {
          await reloadFromIndexedDb();
        }
        reportDomainSync({
          domainId: 'valuation',
          mode: 'cloud',
          isSyncing: false,
          lastSyncedAt: new Date().toISOString(),
          pendingOutboxCount: res.pendingOutboxCount,
          error: null,
        });
      } catch (err) {
        reportDomainSync({
          domainId: 'valuation',
          mode: 'cloud',
          isSyncing: false,
          lastSyncedAt: null,
          error: err instanceof Error ? err.message : 'Lỗi đồng bộ Cloud.',
        });
      } finally {
        syncBusyRef.current = false;
      }
    },
    [supabase, user, reportDomainSync, reloadFromIndexedDb]
  );

  const scheduleBackgroundSync = useCallback(() => {
    if (!supabase || !user) return;
    if (syncTimerRef.current !== null) {
      window.clearTimeout(syncTimerRef.current);
    }
    syncTimerRef.current = window.setTimeout(() => {
      syncTimerRef.current = null;
      void syncCloudNow(false);
    }, 800);
  }, [supabase, user, syncCloudNow]);

  useEffect(() => {
    if (!ready) return;
    void syncCloudNow(false);
    if (!supabase || !user) return;

    const intervalId = window.setInterval(() => {
      if (!document.hidden) {
        void syncCloudNow(false);
      }
    }, 15000);
    return () => window.clearInterval(intervalId);
  }, [ready, supabase, user, syncCloudNow]);

  const setActiveTabGroup = useCallback(
    (group: ValuationTabGroup) => {
      setActiveTabGroupState(group);
      const firstInGroup = topics.find((t) => t.tabGroup === group);
      if (firstInGroup) {
        setActiveTopicSlug(firstInGroup.slug);
      }
    },
    [topics]
  );

  const jumpToTopic = useCallback(
    (topicSlug: string) => {
      const found = topics.find((t) => t.slug === topicSlug);
      if (found) {
        setActiveTabGroupState(found.tabGroup as ValuationTabGroup);
        setActiveTopicSlug(found.slug);
      }
    },
    [topics]
  );

  const referenceMap = useMemo(
    () => new Map(references.map((r) => [r.code, r])),
    [references]
  );

  const progressMap = useMemo(
    () => new Map(userProgressList.map((p) => [p.exerciseId, p])),
    [userProgressList]
  );

  const backlinkMap = useMemo(() => {
    const map = new Map<string, KbBacklinkSummary>();
    const ensure = (code: string): KbBacklinkSummary => {
      if (!map.has(code)) {
        map.set(code, { lessons: [], exercises: [] });
      }
      return map.get(code)!;
    };

    for (const l of lessons) {
      for (const code of l.refIds) {
        ensure(code).lessons.push({
          id: l.id,
          title: l.title,
          topicSlug: l.topicSlug,
        });
      }
    }

    for (const ex of exercises) {
      const preview = ex.questionMd.replace(/[#*`$]/g, '').slice(0, 72);
      for (const code of ex.refIds) {
        ensure(code).exercises.push({
          id: ex.id,
          type: ex.type,
          topicSlug: ex.topicSlug,
          preview: preview.length >= 70 ? `${preview}...` : preview,
        });
      }
    }

    return map;
  }, [lessons, exercises]);

  const openQuickRef = useCallback((codes: string[], initialCode?: string) => {
    const clean = codes.filter(Boolean);
    setDrawerState({
      isOpen: true,
      codes: clean,
      activeCode: initialCode || clean[0],
    });
  }, []);

  const closeQuickRef = useCallback(() => {
    setDrawerState((prev) => ({ ...prev, isOpen: false }));
  }, []);

  const openCrudEditor = useCallback((target: CrudEditorTarget) => {
    setCrudTarget(target);
  }, []);

  const closeCrudEditor = useCallback(() => {
    setCrudTarget(null);
  }, []);

  const openFullLegalDoc = useCallback(
    (ref: Pick<KbReference, 'refType' | 'docNumber' | 'code'>) => {
      const resolved = resolveLegalFullText(ref);
      if (resolved) {
        setFullDocEntry(resolved);
      }
    },
    []
  );

  const closeFullLegalDoc = useCallback(() => {
    setFullDocEntry(null);
  }, []);

  // CRUD Actions
  const saveReference = useCallback(
    async (
      input: Omit<KbReference, 'id' | 'domainId' | 'isSeed' | 'createdAt' | 'updatedAt'> & {
        id?: string;
      }
    ) => {
      const now = new Date().toISOString();
      const existing = input.id
        ? references.find((r) => r.id === input.id)
        : references.find((r) => r.code === input.code);
      const record: KbReference = {
        ...input,
        id: existing?.id ?? input.id ?? makeKbId('ref'),
        domainId: VALUATION_DOMAIN_ID,
        isSeed: false,
        createdAt: existing?.createdAt ?? now,
        updatedAt: now,
        deletedAt: null,
      };
      await putDomainRecord('references', record, { enqueueSync: true });
      await reloadFromIndexedDb();
      scheduleBackgroundSync();
    },
    [references, reloadFromIndexedDb, scheduleBackgroundSync]
  );

  const deleteReference = useCallback(
    async (id: string) => {
      await softDeleteDomainRecord('references', id, VALUATION_DOMAIN_ID);
      await reloadFromIndexedDb();
      scheduleBackgroundSync();
    },
    [reloadFromIndexedDb, scheduleBackgroundSync]
  );

  const saveLesson = useCallback(
    async (
      input: Omit<KbLesson, 'id' | 'domainId' | 'isSeed' | 'createdAt' | 'updatedAt'> & {
        id?: string;
      }
    ) => {
      const now = new Date().toISOString();
      const existing = input.id ? lessons.find((l) => l.id === input.id) : undefined;
      const record: KbLesson = {
        ...input,
        id: existing?.id ?? input.id ?? makeKbId('les'),
        domainId: VALUATION_DOMAIN_ID,
        isSeed: false,
        createdAt: existing?.createdAt ?? now,
        updatedAt: now,
        deletedAt: null,
      };
      await putDomainRecord('lessons', record, { enqueueSync: true });
      await reloadFromIndexedDb();
      scheduleBackgroundSync();
    },
    [lessons, reloadFromIndexedDb, scheduleBackgroundSync]
  );

  const deleteLesson = useCallback(
    async (id: string) => {
      await softDeleteDomainRecord('lessons', id, VALUATION_DOMAIN_ID);
      await reloadFromIndexedDb();
      scheduleBackgroundSync();
    },
    [reloadFromIndexedDb, scheduleBackgroundSync]
  );

  const saveExercise = useCallback(
    async (
      input: Omit<KbExercise, 'id' | 'domainId' | 'isSeed' | 'createdAt' | 'updatedAt'> & {
        id?: string;
      }
    ) => {
      const now = new Date().toISOString();
      const existing = input.id ? exercises.find((e) => e.id === input.id) : undefined;
      const record: KbExercise = {
        ...input,
        id: existing?.id ?? input.id ?? makeKbId('ex'),
        domainId: VALUATION_DOMAIN_ID,
        isSeed: false,
        createdAt: existing?.createdAt ?? now,
        updatedAt: now,
        deletedAt: null,
      };
      await putDomainRecord('exercises', record, { enqueueSync: true });
      await reloadFromIndexedDb();
      scheduleBackgroundSync();
    },
    [exercises, reloadFromIndexedDb, scheduleBackgroundSync]
  );

  const deleteExercise = useCallback(
    async (id: string) => {
      await softDeleteDomainRecord('exercises', id, VALUATION_DOMAIN_ID);
      await reloadFromIndexedDb();
      scheduleBackgroundSync();
    },
    [reloadFromIndexedDb, scheduleBackgroundSync]
  );

  // Automatic Mistake Notebook integration for MCQ (wrong -> auto-add, right -> auto-remove)
  const recordMcqAttempt = useCallback(
    async (exerciseId: string, selectedOption: string, isCorrect: boolean) => {
      const now = new Date().toISOString();
      const cur = progressMap.get(exerciseId);
      const next: KbUserProgress = {
        id: cur?.id ?? `prog-${exerciseId}`,
        domainId: VALUATION_DOMAIN_ID,
        exerciseId,
        isWrong: !isCorrect,
        isMarked: cur?.isMarked ?? false,
        attempts: (cur?.attempts ?? 0) + 1,
        wrongCount: (cur?.wrongCount ?? 0) + (isCorrect ? 0 : 1),
        lastAnswer: selectedOption,
        personalNote: cur?.personalNote ?? '',
        lastPracticedAt: now,
        updatedAt: now,
      };
      await putDomainRecord('user_progress', next, { enqueueSync: true });
      await reloadFromIndexedDb();
      scheduleBackgroundSync();
    },
    [progressMap, reloadFromIndexedDb, scheduleBackgroundSync]
  );

  const toggleManualMark = useCallback(
    async (exerciseId: string) => {
      const now = new Date().toISOString();
      const cur = progressMap.get(exerciseId);
      const next: KbUserProgress = {
        id: cur?.id ?? `prog-${exerciseId}`,
        domainId: VALUATION_DOMAIN_ID,
        exerciseId,
        isWrong: cur?.isWrong ?? false,
        isMarked: !(cur?.isMarked ?? false),
        attempts: cur?.attempts ?? 0,
        wrongCount: cur?.wrongCount ?? 0,
        lastAnswer: cur?.lastAnswer ?? '',
        personalNote: cur?.personalNote ?? '',
        lastPracticedAt: now,
        updatedAt: now,
      };
      await putDomainRecord('user_progress', next, { enqueueSync: true });
      await reloadFromIndexedDb();
      scheduleBackgroundSync();
    },
    [progressMap, reloadFromIndexedDb, scheduleBackgroundSync]
  );

  const saveExerciseNote = useCallback(
    async (exerciseId: string, personalNote: string) => {
      const now = new Date().toISOString();
      const cur = progressMap.get(exerciseId);
      const next: KbUserProgress = {
        id: cur?.id ?? `prog-${exerciseId}`,
        domainId: VALUATION_DOMAIN_ID,
        exerciseId,
        isWrong: cur?.isWrong ?? false,
        isMarked: cur?.isMarked ?? false,
        attempts: cur?.attempts ?? 0,
        wrongCount: cur?.wrongCount ?? 0,
        lastAnswer: cur?.lastAnswer ?? '',
        personalNote,
        lastPracticedAt: cur?.lastPracticedAt ?? now,
        updatedAt: now,
      };
      await putDomainRecord('user_progress', next, { enqueueSync: true });
      await reloadFromIndexedDb();
      scheduleBackgroundSync();
    },
    [progressMap, reloadFromIndexedDb, scheduleBackgroundSync]
  );

  const importBatchRecords = useCallback(
    async (batch: {
      references: KbReference[];
      lessons: KbLesson[];
      exercises: KbExercise[];
    }) => {
      // Deduplicate references by code if updating existing ones
      const mergedRefs = batch.references.map((incoming) => {
        const existing = references.find((r) => r.code === incoming.code);
        return existing ? { ...incoming, id: existing.id, createdAt: existing.createdAt } : incoming;
      });

      await Promise.all([
        putDomainRecordsBulk('references', mergedRefs, { enqueueSync: true }),
        putDomainRecordsBulk('lessons', batch.lessons, { enqueueSync: true }),
        putDomainRecordsBulk('exercises', batch.exercises, { enqueueSync: true }),
      ]);
      await reloadFromIndexedDb();
      scheduleBackgroundSync();
    },
    [references, reloadFromIndexedDb, scheduleBackgroundSync]
  );

  const startMockExam = useCallback(
    async (config: KbExamConfig, questionIds: string[], title: string) => {
      const startMs = Date.now();
      const endsAt = new Date(startMs + config.durationMinutes * 60 * 1000).toISOString();
      const now = new Date(startMs).toISOString();
      const session: KbExamSession = {
        id: makeKbId('exam'),
        domainId: VALUATION_DOMAIN_ID,
        title,
        status: 'in-progress',
        configJson: config,
        questionIds,
        answersJson: {},
        resultJson: null,
        startedAt: now,
        endsAt,
        submittedAt: null,
        updatedAt: now,
      };
      await putDomainRecord('exam_sessions', session, { enqueueSync: true });
      await reloadFromIndexedDb();
      scheduleBackgroundSync();
      return session;
    },
    [reloadFromIndexedDb, scheduleBackgroundSync]
  );

  const updateMockExamDraft = useCallback(
    async (sessionId: string, answersJson: Record<string, KbExamAnswerDraft>) => {
      const cur = examSessions.find((s) => s.id === sessionId);
      if (!cur || cur.status !== 'in-progress') return;
      const next: KbExamSession = {
        ...cur,
        answersJson,
        updatedAt: new Date().toISOString(),
      };
      await putDomainRecord('exam_sessions', next, { enqueueSync: false });
      setExamSessions((prev) => prev.map((s) => (s.id === sessionId ? next : s)));
    },
    [examSessions]
  );

  const submitMockExam = useCallback(
    async (sessionId: string, answersJson: Record<string, KbExamAnswerDraft>) => {
      const cur = examSessions.find((s) => s.id === sessionId);
      if (!cur) return null;

      const now = new Date().toISOString();
      const exMap = new Map(exercises.map((e) => [e.id, e]));
      let totalMcq = 0;
      let correctMcq = 0;
      const wrongMcqIds: string[] = [];
      let totalEssay = 0;
      const markedEssayIds: string[] = [];
      const progressUpdates: KbUserProgress[] = [];

      for (const qId of cur.questionIds) {
        const ex = exMap.get(qId);
        if (!ex) continue;
        const draft = answersJson[qId];

        if (ex.type === 'mcq') {
          totalMcq += 1;
          const chosen = (draft?.mcqChoice ?? '').trim().toUpperCase();
          const isCorrect = Boolean(chosen && chosen === ex.correctAnswer.trim().toUpperCase());
          if (isCorrect) {
            correctMcq += 1;
          } else {
            wrongMcqIds.push(qId);
          }

          const oldProg = progressMap.get(qId);
          progressUpdates.push({
            id: oldProg?.id ?? `prog-${qId}`,
            domainId: VALUATION_DOMAIN_ID,
            exerciseId: qId,
            isWrong: !isCorrect,
            isMarked: oldProg?.isMarked ?? false,
            attempts: (oldProg?.attempts ?? 0) + 1,
            wrongCount: (oldProg?.wrongCount ?? 0) + (isCorrect ? 0 : 1),
            lastAnswer: chosen,
            personalNote: oldProg?.personalNote ?? '',
            lastPracticedAt: now,
            updatedAt: now,
          });
        } else {
          totalEssay += 1;
          if (draft?.essaySelfEval === 'needs-review') {
            markedEssayIds.push(qId);
            const oldProg = progressMap.get(qId);
            progressUpdates.push({
              id: oldProg?.id ?? `prog-${qId}`,
              domainId: VALUATION_DOMAIN_ID,
              exerciseId: qId,
              isWrong: oldProg?.isWrong ?? false,
              isMarked: true,
              attempts: (oldProg?.attempts ?? 0) + 1,
              wrongCount: oldProg?.wrongCount ?? 0,
              lastAnswer: draft.essayNotes ?? '',
              personalNote: oldProg?.personalNote ?? '',
              lastPracticedAt: now,
              updatedAt: now,
            });
          }
        }
      }

      const elapsedSeconds = Math.max(
        1,
        Math.round((Date.now() - new Date(cur.startedAt).getTime()) / 1000)
      );
      const resultJson: KbExamResultSummary = {
        totalMcq,
        correctMcq,
        wrongMcqIds,
        totalEssay,
        markedEssayIds,
        scorePct: totalMcq > 0 ? Math.round((correctMcq / totalMcq) * 100) : 100,
        elapsedSeconds,
      };

      const submitted: KbExamSession = {
        ...cur,
        status: 'submitted',
        answersJson,
        resultJson,
        submittedAt: now,
        updatedAt: now,
      };

      await Promise.all([
        putDomainRecord('exam_sessions', submitted, { enqueueSync: true }),
        putDomainRecordsBulk('user_progress', progressUpdates, { enqueueSync: true }),
      ]);
      await reloadFromIndexedDb();
      scheduleBackgroundSync();
      return submitted;
    },
    [examSessions, exercises, progressMap, reloadFromIndexedDb, scheduleBackgroundSync]
  );

  const deleteExamSession = useCallback(
    async (sessionId: string) => {
      await softDeleteDomainRecord('exam_sessions', sessionId, VALUATION_DOMAIN_ID);
      await reloadFromIndexedDb();
      scheduleBackgroundSync();
    },
    [reloadFromIndexedDb, scheduleBackgroundSync]
  );

  const value: ValuationContextValue = {
    ready,
    activeTabGroup,
    setActiveTabGroup,
    activeTopicSlug,
    setActiveTopicSlug,
    jumpToTopic,
    topics,
    references,
    lessons,
    exercises,
    progressMap,
    examSessions,
    referenceMap,
    backlinkMap,
    openQuickRef,
    closeQuickRef,
    drawerState,
    crudTarget,
    openCrudEditor,
    closeCrudEditor,
    fullDocEntry,
    openFullLegalDoc,
    closeFullLegalDoc,
    sidebarNavHost,
    setSidebarNavHost,
    isSearchOpen,
    setIsSearchOpen,
    isImportOpen,
    setIsImportOpen,
    saveReference,
    deleteReference,
    saveLesson,
    deleteLesson,
    saveExercise,
    deleteExercise,
    recordMcqAttempt,
    toggleManualMark,
    saveExerciseNote,
    importBatchRecords,
    startMockExam,
    updateMockExamDraft,
    submitMockExam,
    deleteExamSession,
    syncCloudNow,
  };

  return <ValuationContext.Provider value={value}>{children}</ValuationContext.Provider>;
};

export function useValuation(): ValuationContextValue {
  const ctx = useContext(ValuationContext);
  if (!ctx) {
    throw new Error('useValuation must be used inside ValuationProvider');
  }
  return ctx;
}
