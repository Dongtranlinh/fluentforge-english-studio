import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { User } from '@supabase/supabase-js';
import {
  AppDataState,
  BilingualArticleItem,
  CefrLevel,
  Course,
  CustomClozeItem,
  ListeningLessonStatus,
  ListeningModeTab,
  ListeningQuizQuestion,
  ListeningSubtitleLine,
  ListeningVideoItem,
  ListeningVocabSuggestion,
  MainTab,
  MistakeDetail,
  PartOfSpeech,
  PracticeLog,
  PracticeMainTab,
  PracticeMode,
  PracticeSubTab,
  ReadingPassage,
  ReviewSubMode,
  SchedulePlannerTab,
  SrsQuality,
  StudyPlanTask,
  StudyTaskPillar,
  ThinkingSession,
  ThinkingSourceType,
  Topic,
  TopicSrsSchedule,
  TranslationParagraphItem,
  UserSettings,
  VocabCard,
} from '../types';
import { calculateNextReview, rescheduleTopicCards } from '../lib/srs';
import {
  buildAutoOptimizedState,
  buildDaySchedule,
  buildGlobalSrsUpdateState,
  computeTopicDateAssignment,
  GlobalSrsBatchOptions,
} from '../lib/srsPlanner';
import { getBangkokDateString } from '../lib/time';
import {
  consumeSupabaseShareHash,
  getPublicAppUrl,
  getSupabaseClient,
  getSupabaseConfig,
} from '../lib/supabase';
import {
  exportStateAsJson,
  fetchRemoteWorkspaceTimestamp,
  isUntouchedSeedState,
  loadLocalState,
  parseImportedBackupJson,
  pullStateFromSupabase,
  pushStateToSupabase,
  saveLocalState,
} from '../lib/storage';
import { fetchLanWorkspace, pushLanWorkspace } from '../lib/localSync';
import { createInitialSeedState } from '../data/seedData';

interface SyncStatus {
  mode: 'local' | 'cloud';
  isSyncing: boolean;
  lastSyncedAt: string | null;
  error: string | null;
}

interface LogPracticeOptions {
  cardId?: string;
  courseId?: string;
  isCorrect?: boolean;
  durationSec?: number;
  mistake?: MistakeDetail;
}

interface LibraryDeepLink {
  subTab?: 'topics' | 'cards';
  topicId?: string;
  editCardId?: string;
  openNewCard?: boolean;
  nonce: number;
}

export interface ScheduleDeepLink {
  tab?: SchedulePlannerTab;
  pillar?: StudyTaskPillar;
  topicId?: string;
  targetId?: string;
  subMode?: string;
  date?: string;
  nonce: number;
}

export interface PracticeDeepLink {
  thinkingSessionId?: string;
  listeningVideoId?: string;
  listeningMode?: ListeningModeTab;
  translationTargetId?: string;
  nonce: number;
}

interface AppContextValue {
  state: AppDataState;
  activeTab: MainTab;
  setActiveTab: (tab: MainTab) => void;
  selectedCourseId: string;
  setSelectedCourseId: (id: string) => void;
  selectedTopicId: string;
  setSelectedTopicId: (id: string) => void;
  libraryDeepLink: LibraryDeepLink | null;
  clearLibraryDeepLink: () => void;
  openLibraryEditor: (options?: {
    subTab?: 'topics' | 'cards';
    topicId?: string;
    editCardId?: string;
    openNewCard?: boolean;
  }) => void;
  scheduleDeepLink: ScheduleDeepLink | null;
  clearScheduleDeepLink: () => void;
  practiceDeepLink: PracticeDeepLink | null;
  clearPracticeDeepLink: () => void;
  flashcardMode: 'today' | 'topic';
  setFlashcardMode: (mode: 'today' | 'topic') => void;
  reviewSubMode: ReviewSubMode;
  setReviewSubMode: (mode: ReviewSubMode) => void;
  reviewFocusActive: boolean;
  setReviewFocusActive: (active: boolean) => void;
  practiceMainTab: PracticeMainTab;
  setPracticeMainTab: (tab: PracticeMainTab) => void;
  practiceSubTab: PracticeSubTab;
  setPracticeSubTab: (tab: PracticeSubTab) => void;
  startTodaySession: () => void;
  openTopicReview: (topicId: string) => void;
  openReviewSchedule: (options?: Omit<ScheduleDeepLink, 'nonce'>) => void;
  openPracticeSkill: (
    subTab: PracticeSubTab | 'thinking' | 'translation' | 'listening',
    topicId?: string
  ) => void;
  user: User | null;
  isSupabaseConfigured: boolean;
  lanSyncConnected: boolean;
  syncStatus: SyncStatus;
  signInWithEmail: (email: string, password: string) => Promise<void>;
  signUpWithEmail: (email: string, password: string) => Promise<string>;
  signOut: () => Promise<void>;
  syncNow: () => Promise<void>;
  pullNow: () => Promise<boolean>;
  syncLanNow: (force?: boolean) => Promise<boolean>;
  addCourse: (input: { title: string; description?: string; color?: string }) => Course;
  addTopic: (input: {
    title: string;
    description: string;
    courseId?: string;
    color?: string;
    category?: Topic['category'];
    srsSchedule?: TopicSrsSchedule;
  }) => Topic;
  updateTopic: (
    topicId: string,
    patch: Partial<Pick<Topic, 'title' | 'description' | 'courseId' | 'color' | 'category'>>
  ) => void;
  updateTopicSrsSchedule: (
    topicId: string,
    schedule: TopicSrsSchedule,
    rescheduleMode?: 'none' | 'overdue-and-new' | 'all-pending'
  ) => void;
  scheduleTopicForDate: (
    topicId: string,
    targetDate: string,
    options?: { sourceDate?: string; mode?: 'add-or-pull' | 'move' | 'remove' }
  ) => void;
  autoOptimizeSrsSchedule: (courseId?: string) => void;
  applyGlobalSrsSchedule: (options: GlobalSrsBatchOptions, courseId?: string) => void;
  addStudyTask: (input: {
    title: string;
    pillar: StudyTaskPillar;
    date: string;
    startTime?: string;
    durationMin?: number;
    targetId?: string;
    subMode?: string;
    notes?: string;
    repeatDays?: number[];
  }) => StudyPlanTask;
  updateStudyTask: (
    taskId: string,
    patch: Partial<Omit<StudyPlanTask, 'id' | 'createdAt'>>
  ) => void;
  toggleStudyTaskDone: (taskId: string, dateStr: string) => void;
  deleteStudyTask: (taskId: string, dateStr?: string) => void;
  generateBalancedDailyTasks: (dateStr: string, courseId?: string) => StudyPlanTask[];
  launchStudyTask: (task: StudyPlanTask) => void;
  deleteTopic: (topicId: string) => void;
  addCard: (input: {
    topicId: string;
    word: string;
    phonetic?: string;
    partOfSpeech?: PartOfSpeech;
    definitionEn?: string;
    meaning?: string;
    example?: string;
    exampleTranslation?: string;
    collocations?: string[];
    synonyms?: string[];
    notes?: string;
  }) => VocabCard;
  addCardsBulk: (
    topicId: string,
    items: Array<{
      word: string;
      phonetic?: string;
      partOfSpeech?: PartOfSpeech;
      definitionEn?: string;
      meaning?: string;
      example?: string;
      exampleTranslation?: string;
      collocations?: string[];
      synonyms?: string[];
      notes?: string;
    }>
  ) => VocabCard[];
  updateCard: (
    cardId: string,
    patch: Partial<
      Pick<
        VocabCard,
        | 'topicId'
        | 'word'
        | 'phonetic'
        | 'partOfSpeech'
        | 'definitionEn'
        | 'meaning'
        | 'example'
        | 'exampleTranslation'
        | 'collocations'
        | 'synonyms'
        | 'notes'
      >
    >
  ) => void;
  moveCardsToTopic: (cardIds: string[], targetTopicId: string) => void;
  deleteCardsBulk: (cardIds: string[]) => void;
  resetCardSrs: (cardId: string) => void;
  deleteCard: (cardId: string) => void;
  reviewCard: (cardId: string, quality: SrsQuality, durationSec?: number) => void;
  logPractice: (
    mode: PracticeMode,
    itemsCount: number,
    topicId?: string,
    score?: number,
    options?: LogPracticeOptions
  ) => void;
  createThinkingSession: (input: {
    title: string;
    sourceType: ThinkingSourceType;
    sourceUrl: string;
    contentText: string;
  }) => ThinkingSession;
  updateThinkingSession: (sessionId: string, patch: Partial<ThinkingSession>) => void;
  deleteThinkingSession: (sessionId: string) => void;
  addCustomClozeItem: (input: {
    topicId: string;
    title: string;
    kind: 'paragraph' | 'dialogue';
    templateText: string;
  }) => CustomClozeItem;
  deleteCustomClozeItem: (id: string) => void;
  addReadingPassage: (input: Omit<ReadingPassage, 'id'>) => ReadingPassage;
  addCustomTranslationParagraph: (input: {
    topicName: string;
    level: 'A2' | 'B1' | 'B2' | 'C1';
    titleEn: string;
    titleVi: string;
    enText: string;
    viSample: string;
  }) => TranslationParagraphItem;
  deleteCustomTranslationParagraph: (id: string) => void;
  markTranslationCompleted: (id: string) => void;
  addBilingualArticle: (input: {
    sourceName: string;
    category: string;
    titleEn: string;
    titleVi: string;
    sourceUrl?: string;
    paragraphs: { en: string; vi: string }[];
  }) => BilingualArticleItem;
  deleteBilingualArticle: (id: string) => void;
  addListeningVideo: (input: {
    titleEn: string;
    titleVi?: string;
    channel: string;
    category: string;
    level: CefrLevel;
    youtubeId?: string;
    videoUrl?: string;
    thumbnailUrl?: string;
    durationLabel?: string;
    durationSec?: number;
    lines: ListeningSubtitleLine[];
    vocabSuggestions?: ListeningVocabSuggestion[];
  }) => ListeningVideoItem;
  deleteListeningVideo: (id: string) => void;
  saveListeningQuiz: (videoId: string, questions: ListeningQuizQuestion[]) => void;
  markListeningLineDone: (
    videoId: string,
    kind: 'dictation' | 'shadowing',
    lineId: string
  ) => void;
  saveListeningQuizScore: (videoId: string, scorePct: number) => void;
  setListeningVideoStatus: (videoId: string, status: ListeningLessonStatus) => void;
  updateSettings: (patch: Partial<UserSettings>) => void;
  exportBackup: () => void;
  importBackup: (rawJson: string) => void;
  resetToSampleData: () => void;
}

const AppContext = createContext<AppContextValue | null>(null);

function makeId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

const TOPIC_PALETTE = ['#2563eb', '#0d9488', '#7c3aed', '#d97706', '#e11d48', '#0284c7'];

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<AppDataState>(() => {
    const initial = loadLocalState();
    const sharedConfig = consumeSupabaseShareHash();
    if (sharedConfig) {
      return {
        ...initial,
        settings: {
          ...initial.settings,
          customSupabaseUrl: sharedConfig.url,
          customSupabaseAnonKey: sharedConfig.anonKey,
        },
      };
    }
    return initial;
  });
  const [activeTab, setActiveTab] = useState<MainTab>('dashboard');
  const [selectedCourseId, setSelectedCourseId] = useState<string>('all');
  const [selectedTopicId, setSelectedTopicId] = useState<string>('all');
  const [libraryDeepLink, setLibraryDeepLink] = useState<LibraryDeepLink | null>(null);
  const [scheduleDeepLink, setScheduleDeepLink] = useState<ScheduleDeepLink | null>(null);
  const [practiceDeepLink, setPracticeDeepLink] = useState<PracticeDeepLink | null>(null);
  const [flashcardMode, setFlashcardMode] = useState<'today' | 'topic'>('today');
  const [reviewSubMode, setReviewSubMode] = useState<ReviewSubMode>('flashcard');
  const [reviewFocusActive, setReviewFocusActive] = useState<boolean>(false);
  const [practiceMainTab, setPracticeMainTab] = useState<PracticeMainTab>('thinking');
  const [practiceSubTab, setPracticeSubTab] = useState<PracticeSubTab>('learn');
  const [user, setUser] = useState<User | null>(null);
  const [lanSyncConnected, setLanSyncConnected] = useState(false);
  const [syncStatus, setSyncStatus] = useState<SyncStatus>({
    mode: 'local',
    isSyncing: false,
    lastSyncedAt: null,
    error: null,
  });
  const skipNextAutoPushRef = useRef(false);
  const hasPulledInitialRef = useRef(false);
  const hasPendingLocalPushRef = useRef(false);
  const pendingPushTimerRef = useRef<number | null>(null);
  const lastCloudPullAtRef = useRef(0);
  const lastKnownCloudStampRef = useRef<string | null>(null);
  const cloudSyncBusyRef = useRef(false);
  const skipNextLanPushRef = useRef(false);
  const lanInitializedRef = useRef(false);
  const stateRef = useRef(state);
  stateRef.current = state;

  const supabaseConfig = useMemo(
    () => getSupabaseConfig(state.settings.customSupabaseUrl, state.settings.customSupabaseAnonKey),
    [state.settings.customSupabaseUrl, state.settings.customSupabaseAnonKey]
  );

  const supabase = useMemo(
    () => getSupabaseClient(state.settings.customSupabaseUrl, state.settings.customSupabaseAnonKey),
    [state.settings.customSupabaseUrl, state.settings.customSupabaseAnonKey]
  );

  // Persist theme attribute on document
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', state.settings.theme);
  }, [state.settings.theme]);

  // Persist state locally whenever it changes
  useEffect(() => {
    saveLocalState(state);
  }, [state]);

  // Automatic LAN workspace sync (shares data between PC and phone when connected to local Vite server)
  useEffect(() => {
    let active = true;

    const pullLatestFromLan = async (isInitial = false) => {
      const result = await fetchLanWorkspace();
      if (!active || !result.available) return;
      if (isInitial) {
        setLanSyncConnected(true);
        lanInitializedRef.current = true;
      }

      const local = stateRef.current;
      const localTime = new Date(local.updatedAt).getTime();

      if (result.data) {
        const remoteTime = new Date(result.data.updatedAt).getTime();
        if (Number.isFinite(remoteTime) && (!Number.isFinite(localTime) || remoteTime > localTime)) {
          skipNextLanPushRef.current = true;
          setState(result.data);
          return;
        }
        if (isInitial && Number.isFinite(localTime) && localTime > remoteTime) {
          await pushLanWorkspace(local);
        }
      } else if (isInitial) {
        await pushLanWorkspace(local);
      }
    };

    void pullLatestFromLan(true);

    const intervalId = window.setInterval(() => {
      if (!document.hidden && lanInitializedRef.current) {
        void pullLatestFromLan(false);
      }
    }, 4000);

    const onFocusOrVisible = () => {
      if (!document.hidden && lanInitializedRef.current) {
        void pullLatestFromLan(false);
      }
    };

    window.addEventListener('focus', onFocusOrVisible);
    document.addEventListener('visibilitychange', onFocusOrVisible);

    return () => {
      active = false;
      window.clearInterval(intervalId);
      window.removeEventListener('focus', onFocusOrVisible);
      document.removeEventListener('visibilitychange', onFocusOrVisible);
    };
  }, []);

  // Push local changes to LAN workspace file (debounced)
  useEffect(() => {
    if (!lanSyncConnected || !lanInitializedRef.current) return;
    if (skipNextLanPushRef.current) {
      skipNextLanPushRef.current = false;
      return;
    }

    const timer = window.setTimeout(() => {
      void pushLanWorkspace(state).then((res) => {
        if (res.newerRemote) {
          const remoteTime = new Date(res.newerRemote.updatedAt).getTime();
          const localTime = new Date(stateRef.current.updatedAt).getTime();
          if (Number.isFinite(remoteTime) && (!Number.isFinite(localTime) || remoteTime > localTime)) {
            skipNextLanPushRef.current = true;
            setState(res.newerRemote);
          }
        }
      });
    }, 400);

    return () => window.clearTimeout(timer);
  }, [state, lanSyncConnected]);

  const syncLanNow = useCallback(async (force = false) => {
    const nextState: AppDataState = force
      ? { ...stateRef.current, updatedAt: new Date().toISOString() }
      : stateRef.current;
    if (force) {
      skipNextLanPushRef.current = true;
      setState(nextState);
    }
    const res = await pushLanWorkspace(nextState, force);
    if (res.ok) {
      setLanSyncConnected(true);
      lanInitializedRef.current = true;
      if (res.newerRemote && !force) {
        skipNextLanPushRef.current = true;
        setState(res.newerRemote);
      }
      return true;
    }
    return false;
  }, []);

  // Keep selectedTopicId & selectedCourseId valid if topics/courses were deleted
  useEffect(() => {
    if (selectedCourseId !== 'all' && !state.courses.some((c) => c.id === selectedCourseId)) {
      setSelectedCourseId('all');
    }
    if (selectedTopicId !== 'all' && !state.topics.some((t) => t.id === selectedTopicId)) {
      setSelectedTopicId('all');
    }
  }, [state.courses, state.topics, selectedCourseId, selectedTopicId]);

  // Monitor Supabase auth state
  useEffect(() => {
    if (!supabase) {
      setUser(null);
      setSyncStatus((prev) => ({ ...prev, mode: 'local' }));
      return;
    }

    let mounted = true;
    supabase.auth.getSession().then(({ data }) => {
      if (!mounted) return;
      setUser(data.session?.user ?? null);
      setSyncStatus((prev) => ({
        ...prev,
        mode: data.session?.user ? 'cloud' : 'local',
      }));
    });

    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
      setSyncStatus((prev) => ({
        ...prev,
        mode: session?.user ? 'cloud' : 'local',
        error: null,
      }));
    });

    return () => {
      mounted = false;
      sub.subscription.unsubscribe();
    };
  }, [supabase]);

  const userId = user?.id ?? null;

  const mergeRemoteIntoLocal = useCallback((remote: AppDataState, forcePull = false): boolean => {
    const local = stateRef.current;
    const localUntouched = isUntouchedSeedState(local);
    const remoteUntouched = isUntouchedSeedState(remote);
    const localTime = new Date(local.updatedAt).getTime();
    const remoteTime = new Date(remote.updatedAt).getTime();

    const shouldApply =
      forcePull ||
      (localUntouched && !remoteUntouched) ||
      (Number.isFinite(remoteTime) && (!Number.isFinite(localTime) || remoteTime > localTime));

    if (shouldApply) {
      skipNextAutoPushRef.current = true;
      hasPendingLocalPushRef.current = false;
      lastKnownCloudStampRef.current = remote.updatedAt;
      setState({
        ...remote,
        settings: {
          ...remote.settings,
          geminiApiKey: local.settings.geminiApiKey,
          customSupabaseUrl: local.settings.customSupabaseUrl,
          customSupabaseAnonKey: local.settings.customSupabaseAnonKey,
        },
      });
      return true;
    }
    return false;
  }, []);

  // Pull from Supabase automatically upon login, on tab return, and every 10s while visible
  useEffect(() => {
    if (!supabase || !userId) {
      hasPulledInitialRef.current = false;
      hasPendingLocalPushRef.current = false;
      lastKnownCloudStampRef.current = null;
      return;
    }
    let active = true;
    setSyncStatus((prev) => ({ ...prev, isSyncing: true, error: null }));

    const runCloudSync = async (isInitial: boolean) => {
      if (cloudSyncBusyRef.current) return;
      cloudSyncBusyRef.current = true;
      try {
        lastCloudPullAtRef.current = Date.now();

        if (!isInitial) {
          const remoteStamp = await fetchRemoteWorkspaceTimestamp(supabase, userId);
          if (!active) return;

          if (!remoteStamp || remoteStamp === lastKnownCloudStampRef.current) {
            // Retry pushing any local edits that failed while offline or throttled
            if (hasPendingLocalPushRef.current) {
              const stamp = await pushStateToSupabase(supabase, userId, stateRef.current);
              if (!active) return;
              hasPendingLocalPushRef.current = false;
              lastKnownCloudStampRef.current = stamp;
              setSyncStatus({
                mode: 'cloud',
                isSyncing: false,
                lastSyncedAt: new Date().toISOString(),
                error: null,
              });
            }
            return;
          }

          if (hasPendingLocalPushRef.current) {
            const stampTime = new Date(remoteStamp).getTime();
            const localTime = new Date(stateRef.current.updatedAt).getTime();
            if (
              !isUntouchedSeedState(stateRef.current) &&
              Number.isFinite(stampTime) &&
              Number.isFinite(localTime) &&
              stampTime <= localTime
            ) {
              const stamp = await pushStateToSupabase(supabase, userId, stateRef.current);
              if (!active) return;
              hasPendingLocalPushRef.current = false;
              lastKnownCloudStampRef.current = stamp;
              setSyncStatus({
                mode: 'cloud',
                isSyncing: false,
                lastSyncedAt: new Date().toISOString(),
                error: null,
              });
              return;
            }
          }
        }

        const remote = await pullStateFromSupabase(supabase, userId);
        if (!active) return;
        hasPulledInitialRef.current = true;

        if (remote) {
          const forceCleanPull = !isInitial && !hasPendingLocalPushRef.current;
          const appliedRemote = mergeRemoteIntoLocal(remote, forceCleanPull);
          lastKnownCloudStampRef.current = remote.updatedAt;
          if (!appliedRemote && (isInitial || hasPendingLocalPushRef.current)) {
            const local = stateRef.current;
            const localTime = new Date(local.updatedAt).getTime();
            const remoteTime = new Date(remote.updatedAt).getTime();
            if (
              !isUntouchedSeedState(local) &&
              Number.isFinite(localTime) &&
              Number.isFinite(remoteTime) &&
              localTime > remoteTime
            ) {
              const stamp = await pushStateToSupabase(supabase, userId, local);
              hasPendingLocalPushRef.current = false;
              lastKnownCloudStampRef.current = stamp;
            }
          }
        } else if (isInitial || hasPendingLocalPushRef.current) {
          // Brand-new cloud account: push initial local workspace immediately
          const stamp = await pushStateToSupabase(supabase, userId, stateRef.current);
          hasPendingLocalPushRef.current = false;
          lastKnownCloudStampRef.current = stamp;
        }

        if (!active) return;
        setSyncStatus({
          mode: 'cloud',
          isSyncing: false,
          lastSyncedAt: new Date().toISOString(),
          error: null,
        });
      } catch (err: unknown) {
        if (!active) return;
        hasPulledInitialRef.current = true;
        const msg =
          err instanceof Error
            ? err.message
            : typeof err === 'object' && err && 'message' in err
              ? String((err as { message: unknown }).message)
              : 'Lỗi tải dữ liệu Supabase';
        setSyncStatus((prev) => ({
          ...prev,
          isSyncing: false,
          error: msg,
        }));
      } finally {
        cloudSyncBusyRef.current = false;
      }
    };

    void runCloudSync(true);

    const onReturnToTab = () => {
      if (document.hidden || !hasPulledInitialRef.current) return;
      if (Date.now() - lastCloudPullAtRef.current < 3000 && !hasPendingLocalPushRef.current) return;
      void runCloudSync(false);
    };

    const pollId = window.setInterval(() => {
      if (!document.hidden && navigator.onLine && hasPulledInitialRef.current) {
        void runCloudSync(false);
      }
    }, 10000);

    window.addEventListener('focus', onReturnToTab);
    window.addEventListener('online', onReturnToTab);
    document.addEventListener('visibilitychange', onReturnToTab);

    return () => {
      active = false;
      window.clearInterval(pollId);
      window.removeEventListener('focus', onReturnToTab);
      window.removeEventListener('online', onReturnToTab);
      document.removeEventListener('visibilitychange', onReturnToTab);
    };
  }, [supabase, userId, mergeRemoteIntoLocal]);

  const pullNow = useCallback(async (): Promise<boolean> => {
    if (!supabase || !user) {
      throw new Error('Bạn chưa đăng nhập Supabase.');
    }
    setSyncStatus((prev) => ({ ...prev, isSyncing: true, error: null }));
    try {
      lastCloudPullAtRef.current = Date.now();
      const remote = await pullStateFromSupabase(supabase, user.id);
      let applied = false;
      if (remote) {
        lastKnownCloudStampRef.current = remote.updatedAt;
        applied = mergeRemoteIntoLocal(remote, true);
      }
      setSyncStatus({
        mode: 'cloud',
        isSyncing: false,
        lastSyncedAt: new Date().toISOString(),
        error: null,
      });
      return applied;
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : typeof err === 'object' && err && 'message' in err
            ? String((err as { message: unknown }).message)
            : 'Lỗi tải dữ liệu Supabase';
      setSyncStatus((prev) => ({ ...prev, isSyncing: false, error: msg }));
      throw new Error(msg);
    }
  }, [supabase, user, mergeRemoteIntoLocal]);

  const syncNow = useCallback(async () => {
    if (!supabase || !user) {
      throw new Error('Bạn chưa đăng nhập Supabase.');
    }
    setSyncStatus((prev) => ({ ...prev, isSyncing: true, error: null }));
    try {
      const nextState: AppDataState = {
        ...stateRef.current,
        updatedAt: new Date().toISOString(),
      };
      skipNextAutoPushRef.current = true;
      hasPendingLocalPushRef.current = false;
      setState(nextState);
      const stamp = await pushStateToSupabase(supabase, user.id, nextState);
      lastKnownCloudStampRef.current = stamp;
      setSyncStatus({
        mode: 'cloud',
        isSyncing: false,
        lastSyncedAt: new Date().toISOString(),
        error: null,
      });
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : typeof err === 'object' && err && 'message' in err
            ? String((err as { message: unknown }).message)
            : 'Lỗi đồng bộ Supabase';
      setSyncStatus((prev) => ({ ...prev, isSyncing: false, error: msg }));
      throw new Error(msg);
    }
  }, [supabase, user]);

  const flushPendingCloudPush = useCallback(() => {
    if (!supabase || !user || !hasPulledInitialRef.current || !hasPendingLocalPushRef.current) return;
    if (cloudSyncBusyRef.current) return;
    if (pendingPushTimerRef.current !== null) {
      window.clearTimeout(pendingPushTimerRef.current);
      pendingPushTimerRef.current = null;
    }

    cloudSyncBusyRef.current = true;
    setSyncStatus((prev) => ({ ...prev, isSyncing: true, error: null }));
    pushStateToSupabase(supabase, user.id, stateRef.current)
      .then((stamp) => {
        hasPendingLocalPushRef.current = false;
        lastKnownCloudStampRef.current = stamp;
        setSyncStatus({
          mode: 'cloud',
          isSyncing: false,
          lastSyncedAt: new Date().toISOString(),
          error: null,
        });
      })
      .catch((err: unknown) => {
        const msg =
          err instanceof Error
            ? err.message
            : typeof err === 'object' && err && 'message' in err
              ? String((err as { message: unknown }).message)
              : 'Lỗi tự động đồng bộ Supabase';
        setSyncStatus((prev) => ({ ...prev, isSyncing: false, error: msg }));
      })
      .finally(() => {
        cloudSyncBusyRef.current = false;
      });
  }, [supabase, user]);

  // Fast debounced auto-push whenever local state changes while logged into Supabase
  useEffect(() => {
    if (!supabase || !user || !hasPulledInitialRef.current) return;
    if (skipNextAutoPushRef.current) {
      skipNextAutoPushRef.current = false;
      return;
    }

    hasPendingLocalPushRef.current = true;
    if (pendingPushTimerRef.current !== null) {
      window.clearTimeout(pendingPushTimerRef.current);
    }
    pendingPushTimerRef.current = window.setTimeout(() => {
      pendingPushTimerRef.current = null;
      flushPendingCloudPush();
    }, 600);

    return () => {
      if (pendingPushTimerRef.current !== null) {
        window.clearTimeout(pendingPushTimerRef.current);
        pendingPushTimerRef.current = null;
      }
    };
  }, [supabase, user, state, flushPendingCloudPush]);

  // Flush pending local edits immediately before mobile browser suspends/closes tab
  useEffect(() => {
    const onHideOrExit = () => {
      if (document.hidden) {
        flushPendingCloudPush();
      }
    };
    const onPageHide = () => {
      flushPendingCloudPush();
    };
    document.addEventListener('visibilitychange', onHideOrExit);
    window.addEventListener('pagehide', onPageHide);
    return () => {
      document.removeEventListener('visibilitychange', onHideOrExit);
      window.removeEventListener('pagehide', onPageHide);
    };
  }, [flushPendingCloudPush]);

  const signInWithEmail = useCallback(
    async (email: string, password: string) => {
      if (!supabase) throw new Error('Chưa cấu hình Supabase URL & Anon Key.');
      try {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
      } catch (err) {
        const msg = err instanceof Error ? err.message : '';
        if (/failed to fetch|load failed|networkerror/i.test(msg)) {
          await new Promise((resolve) => window.setTimeout(resolve, 400));
          const { error: retryErr } = await supabase.auth.signInWithPassword({ email, password });
          if (retryErr) throw retryErr;
          return;
        }
        throw err;
      }
    },
    [supabase]
  );

  const signUpWithEmail = useCallback(
    async (email: string, password: string) => {
      if (!supabase) throw new Error('Chưa cấu hình Supabase URL & Anon Key.');
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          emailRedirectTo: getPublicAppUrl(),
        },
      });
      if (error) throw error;
      if (data.session) {
        return 'Đăng ký và đăng nhập thành công!';
      }
      return 'Đăng ký thành công! Hãy kiểm tra email để xác nhận tài khoản trước khi đăng nhập.';
    },
    [supabase]
  );

  const signOut = useCallback(async () => {
    if (!supabase) return;
    await supabase.auth.signOut();
  }, [supabase]);

  const addCourse = useCallback(
    (input: { title: string; description?: string; color?: string }) => {
      const now = new Date().toISOString();
      const newCourse: Course = {
        id: makeId('course'),
        title: input.title.trim(),
        description: input.description?.trim() ?? '',
        color: input.color ?? TOPIC_PALETTE[state.courses.length % TOPIC_PALETTE.length],
        createdAt: now,
      };
      setState((prev) => ({
        ...prev,
        courses: [...prev.courses, newCourse],
        updatedAt: now,
      }));
      return newCourse;
    },
    [state.courses.length]
  );

  const addTopic = useCallback(
    (input: {
      title: string;
      description: string;
      courseId?: string;
      color?: string;
      category?: Topic['category'];
      srsSchedule?: TopicSrsSchedule;
    }) => {
      const defaultCourseId =
        input.courseId ??
        (selectedCourseId !== 'all' ? selectedCourseId : state.courses[0]?.id ?? 'course-english');
      const newTopic: Topic = {
        id: makeId('topic'),
        courseId: defaultCourseId,
        title: input.title.trim(),
        description: input.description.trim(),
        category: input.category ?? 'custom',
        color: input.color ?? TOPIC_PALETTE[state.topics.length % TOPIC_PALETTE.length],
        srsSchedule: input.srsSchedule,
        createdAt: new Date().toISOString(),
      };
      setState((prev) => ({
        ...prev,
        topics: [newTopic, ...prev.topics],
        updatedAt: new Date().toISOString(),
      }));
      return newTopic;
    },
    [selectedCourseId, state.courses, state.topics.length]
  );

  const updateTopic = useCallback(
    (
      topicId: string,
      patch: Partial<Pick<Topic, 'title' | 'description' | 'courseId' | 'color' | 'category'>>
    ) => {
      const now = new Date().toISOString();
      setState((prev) => ({
        ...prev,
        topics: prev.topics.map((t) => (t.id === topicId ? { ...t, ...patch } : t)),
        practiceLogs: patch.courseId
          ? prev.practiceLogs.map((l) =>
              l.topicId === topicId ? { ...l, courseId: patch.courseId } : l
            )
          : prev.practiceLogs,
        updatedAt: now,
      }));
    },
    []
  );

  const updateTopicSrsSchedule = useCallback(
    (
      topicId: string,
      schedule: TopicSrsSchedule,
      rescheduleMode: 'none' | 'overdue-and-new' | 'all-pending' = 'none'
    ) => {
      const now = new Date().toISOString();
      const updatedSchedule: TopicSrsSchedule = {
        ...schedule,
        updatedAt: now,
      };
      setState((prev) => ({
        ...prev,
        topics: prev.topics.map((t) =>
          t.id === topicId ? { ...t, srsSchedule: updatedSchedule } : t
        ),
        cards:
          rescheduleMode === 'none'
            ? prev.cards
            : rescheduleTopicCards(prev.cards, topicId, updatedSchedule, rescheduleMode),
        studyTasks: (prev.studyTasks ?? []).map((task) => {
          if (task.pillar !== 'flashcard' || task.targetId !== topicId) return task;
          const nextStartTime = updatedSchedule.enabled
            ? updatedSchedule.startTime ?? task.startTime
            : task.startTime;
          const shouldShiftDate =
            updatedSchedule.enabled &&
            updatedSchedule.startDate &&
            !task.repeatDays?.length &&
            task.date < updatedSchedule.startDate &&
            !task.completedDates.includes(task.date);
          return {
            ...task,
            date: shouldShiftDate && updatedSchedule.startDate ? updatedSchedule.startDate : task.date,
            startTime: nextStartTime,
            updatedAt: now,
          };
        }),
        updatedAt: now,
      }));
    },
    []
  );

  const scheduleTopicForDate = useCallback(
    (
      topicId: string,
      targetDate: string,
      options?: { sourceDate?: string; mode?: 'add-or-pull' | 'move' | 'remove' }
    ) => {
      const now = new Date().toISOString();
      const mode = options?.mode ?? 'add-or-pull';
      const sourceDate = options?.sourceDate;
      setState((prev) => {
        const targetTopic = prev.topics.find((t) => t.id === topicId);
        if (!targetTopic) return prev;
        const { nextSchedule, nextCards } = computeTopicDateAssignment(
          prev.cards,
          targetTopic,
          {
            targetDate,
            sourceDate,
            mode,
          },
          prev.settings.dailyNewLimit
        );

        let nextTasks = prev.studyTasks ?? [];
        if (mode === 'remove') {
          nextTasks = nextTasks.filter(
            (task) =>
              !(
                task.pillar === 'flashcard' &&
                task.targetId === topicId &&
                !task.repeatDays?.length &&
                task.date === targetDate
              )
          );
        } else if (mode === 'move' && sourceDate && sourceDate !== targetDate) {
          nextTasks = nextTasks.map((task) =>
            task.pillar === 'flashcard' &&
            task.targetId === topicId &&
            !task.repeatDays?.length &&
            task.date === sourceDate
              ? { ...task, date: targetDate, updatedAt: now }
              : task
          );
        }

        return {
          ...prev,
          topics: prev.topics.map((t) =>
            t.id === topicId ? { ...t, srsSchedule: nextSchedule } : t
          ),
          cards: nextCards,
          studyTasks: nextTasks,
          updatedAt: now,
        };
      });
    },
    []
  );

  const autoOptimizeSrsSchedule = useCallback((courseId = 'all') => {
    const now = new Date().toISOString();
    setState((prev) => {
      const scopedTopicIds = new Set(
        (courseId === 'all'
          ? prev.topics
          : prev.topics.filter((t) => t.courseId === courseId)
        ).map((t) => t.id)
      );
      const targetTopics = prev.topics.filter((t) => scopedTopicIds.has(t.id));
      const { nextTopics, nextCards } = buildAutoOptimizedState(
        targetTopics,
        prev.cards,
        prev.settings.dailyNewLimit
      );
      const nextMap = new Map(nextTopics.map((t) => [t.id, t]));
      return {
        ...prev,
        topics: prev.topics.map((t) => nextMap.get(t.id) ?? t),
        cards: nextCards,
        studyTasks: (prev.studyTasks ?? []).map((task) => {
          if (task.pillar !== 'flashcard' || !task.targetId) return task;
          const updatedTopic = nextMap.get(task.targetId);
          const sched = updatedTopic?.srsSchedule;
          if (!sched?.enabled) return task;
          const shiftDate =
            sched.startDate &&
            !task.repeatDays?.length &&
            task.date < sched.startDate &&
            !task.completedDates.includes(task.date);
          return {
            ...task,
            date: shiftDate && sched.startDate ? sched.startDate : task.date,
            startTime: sched.startTime ?? task.startTime,
            updatedAt: now,
          };
        }),
        updatedAt: now,
      };
    });
  }, []);

  const applyGlobalSrsSchedule = useCallback(
    (options: GlobalSrsBatchOptions, courseId = 'all') => {
      const now = new Date().toISOString();
      setState((prev) => {
        const scopedTopicIds = new Set(
          (courseId === 'all'
            ? prev.topics
            : prev.topics.filter((t) => t.courseId === courseId)
          ).map((t) => t.id)
        );
        const targetTopics = prev.topics.filter((t) => scopedTopicIds.has(t.id));
        const { nextTopics, nextCards } = buildGlobalSrsUpdateState(
          targetTopics,
          prev.cards,
          options,
          prev.settings.dailyNewLimit
        );
        const nextMap = new Map(nextTopics.map((t) => [t.id, t]));
        return {
          ...prev,
          topics: prev.topics.map((t) => nextMap.get(t.id) ?? t),
          cards: nextCards,
          studyTasks: (prev.studyTasks ?? []).map((task) => {
            if (task.pillar !== 'flashcard' || !task.targetId) return task;
            const updatedTopic = nextMap.get(task.targetId);
            const sched = updatedTopic?.srsSchedule;
            if (!sched?.enabled) return task;
            const shiftDate =
              sched.startDate &&
              !task.repeatDays?.length &&
              task.date < sched.startDate &&
              !task.completedDates.includes(task.date);
            return {
              ...task,
              date: shiftDate && sched.startDate ? sched.startDate : task.date,
              startTime: sched.startTime ?? task.startTime,
              updatedAt: now,
            };
          }),
          updatedAt: now,
        };
      });
    },
    []
  );

  const addStudyTask = useCallback(
    (input: {
      title: string;
      pillar: StudyTaskPillar;
      date: string;
      startTime?: string;
      durationMin?: number;
      targetId?: string;
      subMode?: string;
      notes?: string;
      repeatDays?: number[];
    }): StudyPlanTask => {
      const now = new Date().toISOString();
      const newTask: StudyPlanTask = {
        id: makeId('task'),
        title: input.title.trim() || 'Nhiệm vụ học tập',
        pillar: input.pillar,
        date: input.date || getBangkokDateString(),
        startTime: input.startTime || undefined,
        durationMin: Math.max(5, Math.min(240, input.durationMin ?? 15)),
        targetId: input.targetId || undefined,
        subMode: input.subMode || undefined,
        notes: input.notes?.trim() || undefined,
        repeatDays:
          input.repeatDays && input.repeatDays.length > 0 ? [...input.repeatDays].sort() : undefined,
        completedDates: [],
        createdAt: now,
        updatedAt: now,
      };
      setState((prev) => {
        let nextTopics = prev.topics;
        let nextCards = prev.cards;

        // Sync dedicated flashcard task targeting a specific topic with its SRS schedule
        if (newTask.pillar === 'flashcard' && newTask.targetId) {
          const targetTopic = prev.topics.find((t) => t.id === newTask.targetId);
          if (targetTopic) {
            const { nextSchedule, nextCards: updatedCards } = computeTopicDateAssignment(
              prev.cards,
              targetTopic,
              { targetDate: newTask.date, mode: 'add-or-pull' },
              prev.settings.dailyNewLimit
            );
            const mergedSchedule: TopicSrsSchedule = {
              ...nextSchedule,
              startTime: newTask.startTime ?? nextSchedule.startTime,
              updatedAt: now,
            };
            nextTopics = prev.topics.map((t) =>
              t.id === targetTopic.id ? { ...t, srsSchedule: mergedSchedule } : t
            );
            nextCards = updatedCards;
          }
        }

        return {
          ...prev,
          topics: nextTopics,
          cards: nextCards,
          studyTasks: [...(prev.studyTasks ?? []), newTask],
          updatedAt: now,
        };
      });
      return newTask;
    },
    []
  );

  const updateStudyTask = useCallback(
    (taskId: string, patch: Partial<Omit<StudyPlanTask, 'id' | 'createdAt'>>) => {
      const now = new Date().toISOString();
      setState((prev) => {
        const existing = (prev.studyTasks ?? []).find((t) => t.id === taskId);
        if (!existing) return prev;
        const updatedTask: StudyPlanTask = { ...existing, ...patch, updatedAt: now };

        let nextTopics = prev.topics;
        let nextCards = prev.cards;

        if (existing.pillar === 'flashcard' && existing.targetId) {
          const targetTopic = prev.topics.find((t) => t.id === existing.targetId);
          if (targetTopic) {
            const dateChanged = Boolean(patch.date && patch.date !== existing.date);
            const timeChanged =
              patch.startTime !== undefined && patch.startTime !== existing.startTime;

            if (dateChanged && patch.date) {
              const { nextSchedule, nextCards: movedCards } = computeTopicDateAssignment(
                prev.cards,
                targetTopic,
                {
                  targetDate: patch.date,
                  sourceDate: existing.date,
                  mode: 'move',
                },
                prev.settings.dailyNewLimit
              );
              nextTopics = prev.topics.map((t) =>
                t.id === targetTopic.id
                  ? {
                      ...t,
                      srsSchedule: {
                        ...nextSchedule,
                        startTime: timeChanged ? patch.startTime || undefined : nextSchedule.startTime,
                        updatedAt: now,
                      },
                    }
                  : t
              );
              nextCards = movedCards;
            } else if (timeChanged) {
              const curSched = targetTopic.srsSchedule ?? {
                enabled: true,
                priority: 'standard' as const,
                dailyNewLimit: prev.settings.dailyNewLimit || 10,
                dailyReviewLimit: 30,
                intervalMultiplier: 1.0,
                maxIntervalDays: 60,
                studyDays: [0, 1, 2, 3, 4, 5, 6],
              };
              nextTopics = prev.topics.map((t) =>
                t.id === targetTopic.id
                  ? {
                      ...t,
                      srsSchedule: {
                        ...curSched,
                        enabled: true,
                        startTime: patch.startTime || undefined,
                        updatedAt: now,
                      },
                    }
                  : t
              );
            }
          }
        }

        return {
          ...prev,
          topics: nextTopics,
          cards: nextCards,
          studyTasks: (prev.studyTasks ?? []).map((t) => (t.id === taskId ? updatedTask : t)),
          updatedAt: now,
        };
      });
    },
    []
  );

  const toggleStudyTaskDone = useCallback((taskId: string, dateStr: string) => {
    const now = new Date().toISOString();
    setState((prev) => ({
      ...prev,
      studyTasks: (prev.studyTasks ?? []).map((t) => {
        if (t.id !== taskId) return t;
        const done = new Set(t.completedDates ?? []);
        if (done.has(dateStr)) {
          done.delete(dateStr);
        } else {
          done.add(dateStr);
        }
        return {
          ...t,
          completedDates: Array.from(done).sort(),
          updatedAt: now,
        };
      }),
      updatedAt: now,
    }));
  }, []);

  const deleteStudyTask = useCallback((taskId: string, dateStr?: string) => {
    const now = new Date().toISOString();
    setState((prev) => {
      const removed = (prev.studyTasks ?? []).find((t) => t.id === taskId);
      const remainingTasks = (prev.studyTasks ?? []).filter((t) => t.id !== taskId);

      let nextTopics = prev.topics;
      let nextCards = prev.cards;

      // Sync deletion: if removing a topic-bound flashcard task on a date, also remove that topic from that date's SRS plan
      if (removed && removed.pillar === 'flashcard' && removed.targetId) {
        const targetTopic = prev.topics.find((t) => t.id === removed.targetId);
        const affectedDate = dateStr || removed.date;
        if (targetTopic && affectedDate) {
          const stillHasOtherTask = remainingTasks.some(
            (t) =>
              t.pillar === 'flashcard' &&
              t.targetId === targetTopic.id &&
              (t.date === affectedDate || Boolean(t.repeatDays?.length))
          );
          if (!stillHasOtherTask) {
            const { nextSchedule, nextCards: updatedCards } = computeTopicDateAssignment(
              prev.cards,
              targetTopic,
              { targetDate: affectedDate, mode: 'remove' },
              prev.settings.dailyNewLimit
            );
            nextTopics = prev.topics.map((t) =>
              t.id === targetTopic.id ? { ...t, srsSchedule: nextSchedule } : t
            );
            nextCards = updatedCards;
          }
        }
      }

      return {
        ...prev,
        topics: nextTopics,
        cards: nextCards,
        studyTasks: remainingTasks,
        updatedAt: now,
      };
    });
  }, []);

  const generateBalancedDailyTasks = useCallback(
    (dateStr: string, courseId = 'all'): StudyPlanTask[] => {
      const now = new Date().toISOString();
      const created: StudyPlanTask[] = [];
      setState((prev) => {
        const existingOnDate = (prev.studyTasks ?? []).filter((t) => t.date === dateStr);
        const existingPillars = new Set(existingOnDate.map((t) => `${t.pillar}:${t.subMode ?? ''}`));
        const dayPlan = buildDaySchedule(prev, courseId, dateStr);
        const scopedTopics =
          courseId === 'all' ? prev.topics : prev.topics.filter((t) => t.courseId === courseId);
        const primaryTopic = dayPlan.activeTopics[0]?.topic ?? scopedTopics[0];
        const secondaryTopic = dayPlan.activeTopics[1]?.topic ?? primaryTopic;
        const activeSession =
          prev.thinkingSessions.find((s) => s.status !== 'completed' && s.status !== 'archived') ??
          prev.thinkingSessions[0];
        const activeVideo =
          prev.listeningVideos.find((v) => {
            const st = prev.listeningProgress[v.id]?.status;
            return st !== 'completed' && st !== 'archived';
          }) ?? prev.listeningVideos[0];

        if (!existingPillars.has('flashcard:flashcard')) {
          created.push({
            id: makeId('task'),
            title: primaryTopic
              ? `Ôn thẻ SRS: ${primaryTopic.title}`
              : 'Ôn thẻ Phiên hôm nay (SM-2)',
            pillar: 'flashcard',
            date: dateStr,
            startTime: primaryTopic?.srsSchedule?.startTime || '07:30',
            durationMin: 15,
            targetId: primaryTopic?.id ?? 'today',
            subMode: 'flashcard',
            completedDates: [],
            createdAt: now,
            updatedAt: now,
          });
        }

        if (!existingPillars.has('flashcard:speaking')) {
          created.push({
            id: makeId('task'),
            title: secondaryTopic
              ? `Luyện phản xạ Speaking (${secondaryTopic.title})`
              : 'Luyện phản xạ Speaking theo bộ thẻ',
            pillar: 'flashcard',
            date: dateStr,
            startTime: '12:30',
            durationMin: 12,
            targetId: secondaryTopic?.id ?? 'today',
            subMode: 'speaking',
            completedDates: [],
            createdAt: now,
            updatedAt: now,
          });
        }

        if (activeVideo && !existingOnDate.some((t) => t.pillar === 'listening')) {
          created.push({
            id: makeId('task'),
            title: `Luyện nghe Dictation: ${activeVideo.titleEn}`,
            pillar: 'listening',
            date: dateStr,
            startTime: '19:30',
            durationMin: 20,
            targetId: activeVideo.id,
            subMode: 'dictation',
            completedDates: [],
            createdAt: now,
            updatedAt: now,
          });
        }

        if (activeSession && !existingOnDate.some((t) => t.pillar === 'thinking')) {
          created.push({
            id: makeId('task'),
            title: `Luyện tư duy (Note từ & Speak/Rewrite): ${activeSession.title}`,
            pillar: 'thinking',
            date: dateStr,
            startTime: '20:30',
            durationMin: 20,
            targetId: activeSession.id,
            completedDates: [],
            createdAt: now,
            updatedAt: now,
          });
        }

        if (created.length === 0) return prev;
        return {
          ...prev,
          studyTasks: [...(prev.studyTasks ?? []), ...created],
          updatedAt: now,
        };
      });
      return created;
    },
    []
  );

  const deleteTopic = useCallback((topicId: string) => {
    setState((prev) => {
      const removedCardIds = new Set(
        prev.cards.filter((c) => c.topicId === topicId).map((c) => c.id)
      );
      return {
        ...prev,
        topics: prev.topics.filter((t) => t.id !== topicId),
        cards: prev.cards.filter((c) => c.topicId !== topicId),
        studyTasks: (prev.studyTasks ?? []).map((task) =>
          task.pillar === 'flashcard' && task.targetId === topicId
            ? { ...task, targetId: 'today' }
            : task
        ),
        practiceLogs: prev.practiceLogs.filter(
          (l) =>
            l.topicId !== topicId &&
            (!l.cardId || !removedCardIds.has(l.cardId)) &&
            l.mistake?.topicId !== topicId
        ),
        conversations: prev.conversations.filter((c) => c.topicId !== topicId),
        grammarLessons: prev.grammarLessons.filter((g) => g.topicId !== topicId),
        readingPassages: prev.readingPassages.filter((r) => r.topicId !== topicId),
        ieltsDialogues: prev.ieltsDialogues.filter((d) => d.topicId !== topicId),
        customClozeItems: prev.customClozeItems.filter((c) => c.topicId !== topicId),
        dictationItems: prev.dictationItems.filter((d) => d.topicId !== topicId),
        updatedAt: new Date().toISOString(),
      };
    });
    setSelectedTopicId((cur) => (cur === topicId ? 'all' : cur));
  }, []);

  const addCard = useCallback(
    (input: {
      topicId: string;
      word: string;
      phonetic?: string;
      partOfSpeech?: PartOfSpeech;
      definitionEn?: string;
      meaning?: string;
      example?: string;
      exampleTranslation?: string;
      collocations?: string[];
      synonyms?: string[];
      notes?: string;
    }) => {
      const now = new Date().toISOString();
      const newCard: VocabCard = {
        id: makeId('card'),
        topicId: input.topicId,
        word: input.word.trim(),
        phonetic: input.phonetic?.trim() || '',
        partOfSpeech: input.partOfSpeech ?? '',
        definitionEn: input.definitionEn?.trim() || '',
        meaning: input.meaning?.trim() || '',
        example: input.example?.trim() || '',
        exampleTranslation: input.exampleTranslation?.trim() || '',
        collocations: (input.collocations ?? []).map((s) => s.trim()).filter(Boolean),
        synonyms: (input.synonyms ?? []).map((s) => s.trim()).filter(Boolean),
        notes: input.notes?.trim() || '',
        easeFactor: 2.5,
        interval: 0,
        repetitions: 0,
        nextReviewAt: now,
        totalReviews: 0,
        correctCount: 0,
        createdAt: now,
      };
      setState((prev) => ({
        ...prev,
        cards: [newCard, ...prev.cards],
        updatedAt: now,
      }));
      return newCard;
    },
    []
  );

  const addCardsBulk = useCallback(
    (
      topicId: string,
      items: Array<{
        word: string;
        phonetic?: string;
        partOfSpeech?: PartOfSpeech;
        definitionEn?: string;
        meaning?: string;
        example?: string;
        exampleTranslation?: string;
        collocations?: string[];
        synonyms?: string[];
        notes?: string;
      }>
    ) => {
      const now = new Date().toISOString();
      const stamp = Date.now().toString(36);
      const created: VocabCard[] = items
        .filter((it) => it.word.trim().length > 0)
        .map((input, idx) => ({
          id: `card-${stamp}-${idx}-${Math.random().toString(36).slice(2, 5)}`,
          topicId,
          word: input.word.trim(),
          phonetic: input.phonetic?.trim() || '',
          partOfSpeech: input.partOfSpeech ?? '',
          definitionEn: input.definitionEn?.trim() || '',
          meaning: input.meaning?.trim() || '',
          example: input.example?.trim() || '',
          exampleTranslation: input.exampleTranslation?.trim() || '',
          collocations: (input.collocations ?? []).map((s) => s.trim()).filter(Boolean),
          synonyms: (input.synonyms ?? []).map((s) => s.trim()).filter(Boolean),
          notes: input.notes?.trim() || '',
          easeFactor: 2.5,
          interval: 0,
          repetitions: 0,
          nextReviewAt: now,
          totalReviews: 0,
          correctCount: 0,
          createdAt: now,
        }));

      if (created.length === 0) return [];

      setState((prev) => ({
        ...prev,
        cards: [...created, ...prev.cards],
        updatedAt: now,
      }));
      return created;
    },
    []
  );

  const updateCard = useCallback(
    (
      cardId: string,
      patch: Partial<
        Pick<
          VocabCard,
          | 'topicId'
          | 'word'
          | 'phonetic'
          | 'partOfSpeech'
          | 'definitionEn'
          | 'meaning'
          | 'example'
          | 'exampleTranslation'
          | 'collocations'
          | 'synonyms'
          | 'notes'
        >
      >
    ) => {
      const now = new Date().toISOString();
      setState((prev) => {
        const nextCourseId = patch.topicId
          ? prev.topics.find((t) => t.id === patch.topicId)?.courseId
          : undefined;
        return {
          ...prev,
          cards: prev.cards.map((c) => (c.id === cardId ? { ...c, ...patch } : c)),
          practiceLogs: patch.topicId
            ? prev.practiceLogs.map((l) =>
                l.cardId === cardId
                  ? {
                      ...l,
                      topicId: patch.topicId,
                      courseId: nextCourseId ?? l.courseId,
                      mistake: l.mistake
                        ? { ...l.mistake, topicId: patch.topicId }
                        : undefined,
                    }
                  : l
              )
            : prev.practiceLogs,
          updatedAt: now,
        };
      });
    },
    []
  );

  const moveCardsToTopic = useCallback((cardIds: string[], targetTopicId: string) => {
    const idSet = new Set(cardIds);
    const now = new Date().toISOString();
    setState((prev) => {
      const nextCourseId = prev.topics.find((t) => t.id === targetTopicId)?.courseId;
      return {
        ...prev,
        cards: prev.cards.map((c) => (idSet.has(c.id) ? { ...c, topicId: targetTopicId } : c)),
        practiceLogs: prev.practiceLogs.map((l) =>
          l.cardId && idSet.has(l.cardId)
            ? {
                ...l,
                topicId: targetTopicId,
                courseId: nextCourseId ?? l.courseId,
                mistake: l.mistake ? { ...l.mistake, topicId: targetTopicId } : undefined,
              }
            : l
        ),
        updatedAt: now,
      };
    });
  }, []);

  const deleteCardsBulk = useCallback((cardIds: string[]) => {
    const idSet = new Set(cardIds);
    setState((prev) => ({
      ...prev,
      cards: prev.cards.filter((c) => !idSet.has(c.id)),
      practiceLogs: prev.practiceLogs.filter((l) => !l.cardId || !idSet.has(l.cardId)),
      updatedAt: new Date().toISOString(),
    }));
  }, []);

  const resetCardSrs = useCallback((cardId: string) => {
    const now = new Date().toISOString();
    setState((prev) => ({
      ...prev,
      cards: prev.cards.map((c) =>
        c.id === cardId
          ? {
              ...c,
              easeFactor: 2.5,
              interval: 0,
              repetitions: 0,
              nextReviewAt: now,
            }
          : c
      ),
      updatedAt: now,
    }));
  }, []);

  const deleteCard = useCallback((cardId: string) => {
    setState((prev) => ({
      ...prev,
      cards: prev.cards.filter((c) => c.id !== cardId),
      practiceLogs: prev.practiceLogs.filter((l) => l.cardId !== cardId),
      updatedAt: new Date().toISOString(),
    }));
  }, []);

  const reviewCard = useCallback((cardId: string, quality: SrsQuality, durationSec?: number) => {
    const now = new Date().toISOString();
    const today = getBangkokDateString(now);
    setState((prev) => {
      const target = prev.cards.find((c) => c.id === cardId);
      if (!target) return prev;
      const topic = prev.topics.find((t) => t.id === target.topicId);
      const updated = calculateNextReview(target, quality, topic?.srsSchedule);
      const isCorrect = quality >= 3;
      const log: PracticeLog = {
        id: makeId('log'),
        date: today,
        mode: 'flashcard',
        courseId: topic?.courseId,
        topicId: target.topicId,
        cardId: target.id,
        quality,
        wasNew: target.totalReviews === 0,
        isCorrect,
        score: isCorrect ? 100 : 0,
        durationSec: durationSec && durationSec > 0 ? Math.min(durationSec, 600) : 8,
        itemsCount: 1,
        mistake: !isCorrect
          ? {
              target: target.word,
              attempt: 'Quên nghĩa thẻ',
              reason: 'Flashcard SRS',
              cardId: target.id,
              topicId: target.topicId,
            }
          : undefined,
        createdAt: now,
      };
      return {
        ...prev,
        cards: prev.cards.map((c) => (c.id === cardId ? updated : c)),
        practiceLogs: [log, ...prev.practiceLogs].slice(0, 1000),
        updatedAt: now,
      };
    });
  }, []);

  const logPractice = useCallback(
    (
      mode: PracticeMode,
      itemsCount: number,
      topicId?: string,
      score?: number,
      options?: LogPracticeOptions
    ) => {
      const now = new Date().toISOString();
      const today = getBangkokDateString(now);
      setState((prev) => {
        const topic = topicId ? prev.topics.find((t) => t.id === topicId) : undefined;
        const resolvedCorrect =
          options?.isCorrect ?? (typeof score === 'number' ? score >= 70 : true);
        const log: PracticeLog = {
          id: makeId('log'),
          date: today,
          mode,
          courseId: options?.courseId ?? topic?.courseId,
          topicId,
          cardId: options?.cardId,
          isCorrect: resolvedCorrect,
          score,
          durationSec:
            options?.durationSec && options.durationSec > 0
              ? Math.min(options.durationSec, 1800)
              : 20,
          itemsCount,
          mistake: options?.mistake,
          createdAt: now,
        };
        return {
          ...prev,
          practiceLogs: [log, ...prev.practiceLogs].slice(0, 1000),
          updatedAt: now,
        };
      });
    },
    []
  );

  const createThinkingSession = useCallback(
    (input: {
      title: string;
      sourceType: ThinkingSourceType;
      sourceUrl: string;
      contentText: string;
    }) => {
      const now = new Date().toISOString();
      const sessionId = makeId('session');
      const topicId = makeId('topic-input');
      const defaultCourseId =
        selectedCourseId !== 'all' ? selectedCourseId : state.courses[0]?.id ?? 'course-english';

      const linkedTopic: Topic = {
        id: topicId,
        courseId: defaultCourseId,
        title: `Input: ${input.title.trim()}`,
        description: `Từ vựng trích xuất từ ${input.sourceType.toUpperCase()} — "${input.title.trim()}"`,
        category: 'thinking-studio',
        color: '#d97706',
        sourceSessionId: sessionId,
        createdAt: now,
      };

      const newSession: ThinkingSession = {
        id: sessionId,
        title: input.title.trim(),
        sourceType: input.sourceType,
        sourceUrl: input.sourceUrl.trim(),
        contentText: input.contentText.trim(),
        linkedTopicId: topicId,
        status: 'in-progress',
        speakTranscript: '',
        speakDurationSec: 0,
        rewriteText: '',
        selfCheckCompleted: {
          usedNewVocab: false,
          spokeOutLoud: false,
          checkedGrammar: false,
        },
        createdAt: now,
        updatedAt: now,
      };

      setState((prev) => ({
        ...prev,
        topics: [linkedTopic, ...prev.topics],
        thinkingSessions: [newSession, ...prev.thinkingSessions],
        updatedAt: now,
      }));

      return newSession;
    },
    [selectedCourseId, state.courses]
  );

  const updateThinkingSession = useCallback((sessionId: string, patch: Partial<ThinkingSession>) => {
    const now = new Date().toISOString();
    setState((prev) => ({
      ...prev,
      thinkingSessions: prev.thinkingSessions.map((s) =>
        s.id === sessionId ? { ...s, ...patch, updatedAt: now } : s
      ),
      updatedAt: now,
    }));
  }, []);

  const deleteThinkingSession = useCallback((sessionId: string) => {
    setState((prev) => ({
      ...prev,
      thinkingSessions: prev.thinkingSessions.filter((s) => s.id !== sessionId),
      updatedAt: new Date().toISOString(),
    }));
  }, []);

  const addCustomClozeItem = useCallback(
    (input: {
      topicId: string;
      title: string;
      kind: 'paragraph' | 'dialogue';
      templateText: string;
    }) => {
      const now = new Date().toISOString();
      const item: CustomClozeItem = {
        id: makeId('cloze'),
        topicId: input.topicId,
        title: input.title.trim(),
        kind: input.kind,
        templateText: input.templateText.trim(),
        createdAt: now,
      };
      setState((prev) => ({
        ...prev,
        customClozeItems: [item, ...prev.customClozeItems],
        updatedAt: now,
      }));
      return item;
    },
    []
  );

  const deleteCustomClozeItem = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      customClozeItems: prev.customClozeItems.filter((c) => c.id !== id),
      updatedAt: new Date().toISOString(),
    }));
  }, []);

  const addReadingPassage = useCallback((input: Omit<ReadingPassage, 'id'>) => {
    const now = new Date().toISOString();
    const passage: ReadingPassage = {
      ...input,
      id: makeId('read-ai'),
    };
    setState((prev) => ({
      ...prev,
      readingPassages: [passage, ...prev.readingPassages],
      updatedAt: now,
    }));
    return passage;
  }, []);

  const addCustomTranslationParagraph = useCallback(
    (input: {
      topicName: string;
      level: 'A2' | 'B1' | 'B2' | 'C1';
      titleEn: string;
      titleVi: string;
      enText: string;
      viSample: string;
    }) => {
      const now = new Date().toISOString();
      const item: TranslationParagraphItem = {
        id: makeId('tp-custom'),
        topicName: input.topicName.trim() || 'Tự tạo',
        level: input.level,
        titleEn: input.titleEn.trim(),
        titleVi: input.titleVi.trim() || input.titleEn.trim(),
        enText: input.enText.trim(),
        viSample: input.viSample.trim(),
        wordCount: input.enText.trim().split(/\s+/).filter(Boolean).length,
        isCustom: true,
        createdAt: now,
      };
      setState((prev) => ({
        ...prev,
        translationParagraphs: [item, ...prev.translationParagraphs],
        updatedAt: now,
      }));
      return item;
    },
    []
  );

  const deleteCustomTranslationParagraph = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      translationParagraphs: prev.translationParagraphs.filter((p) => p.id !== id),
      completedTranslationIds: prev.completedTranslationIds.filter((cid) => cid !== id),
      updatedAt: new Date().toISOString(),
    }));
  }, []);

  const markTranslationCompleted = useCallback((id: string) => {
    setState((prev) => {
      if (prev.completedTranslationIds.includes(id)) return prev;
      return {
        ...prev,
        completedTranslationIds: [...prev.completedTranslationIds, id],
        updatedAt: new Date().toISOString(),
      };
    });
  }, []);

  const addBilingualArticle = useCallback(
    (input: {
      sourceName: string;
      category: string;
      titleEn: string;
      titleVi: string;
      sourceUrl?: string;
      paragraphs: { en: string; vi: string }[];
    }) => {
      const now = new Date().toISOString();
      const article: BilingualArticleItem = {
        id: makeId('ba-custom'),
        sourceName: input.sourceName.trim() || 'Bài báo cá nhân',
        badgeLabel: 'Tự lưu',
        category: input.category.trim() || 'Tổng hợp',
        titleEn: input.titleEn.trim(),
        titleVi: input.titleVi.trim() || input.titleEn.trim(),
        sourceUrl: input.sourceUrl?.trim(),
        paragraphs: input.paragraphs,
        isCustom: true,
        createdAt: now,
      };
      setState((prev) => ({
        ...prev,
        bilingualArticles: [article, ...prev.bilingualArticles],
        updatedAt: now,
      }));
      return article;
    },
    []
  );

  const deleteBilingualArticle = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      bilingualArticles: prev.bilingualArticles.filter((a) => a.id !== id),
      updatedAt: new Date().toISOString(),
    }));
  }, []);

  const addListeningVideo = useCallback(
    (input: {
      titleEn: string;
      titleVi?: string;
      channel: string;
      category: string;
      level: CefrLevel;
      youtubeId?: string;
      videoUrl?: string;
      thumbnailUrl?: string;
      durationLabel?: string;
      durationSec?: number;
      lines: ListeningSubtitleLine[];
      vocabSuggestions?: ListeningVocabSuggestion[];
    }) => {
      const now = new Date().toISOString();
      const item: ListeningVideoItem = {
        id: makeId('lv-custom'),
        titleEn: input.titleEn.trim(),
        titleVi: input.titleVi?.trim() || input.titleEn.trim(),
        channel: input.channel.trim() || 'Tự thêm',
        category: input.category.trim() || 'Tự chọn',
        level: input.level,
        durationLabel: input.durationLabel?.trim() || 'Video',
        durationSec: input.durationSec ?? 0,
        youtubeId: input.youtubeId?.trim() || undefined,
        videoUrl: input.videoUrl?.trim() || undefined,
        thumbnailUrl:
          input.thumbnailUrl?.trim() ||
          (input.youtubeId
            ? `https://img.youtube.com/vi/${input.youtubeId}/hqdefault.jpg`
            : undefined),
        lines: input.lines,
        vocabSuggestions: input.vocabSuggestions ?? [],
        isCustom: true,
        createdAt: now,
      };
      setState((prev) => ({
        ...prev,
        listeningVideos: [item, ...prev.listeningVideos],
        updatedAt: now,
      }));
      return item;
    },
    []
  );

  const deleteListeningVideo = useCallback((id: string) => {
    setState((prev) => {
      const nextProg = { ...prev.listeningProgress };
      delete nextProg[id];
      return {
        ...prev,
        listeningVideos: prev.listeningVideos.filter((v) => v.id !== id),
        listeningProgress: nextProg,
        updatedAt: new Date().toISOString(),
      };
    });
  }, []);

  const saveListeningQuiz = useCallback((videoId: string, questions: ListeningQuizQuestion[]) => {
    const now = new Date().toISOString();
    setState((prev) => ({
      ...prev,
      listeningVideos: prev.listeningVideos.map((v) =>
        v.id === videoId ? { ...v, quizQuestions: questions } : v
      ),
      updatedAt: now,
    }));
  }, []);

  const markListeningLineDone = useCallback(
    (videoId: string, kind: 'dictation' | 'shadowing', lineId: string) => {
      const now = new Date().toISOString();
      setState((prev) => {
        const cur = prev.listeningProgress[videoId] ?? {
          videoId,
          dictatedLineIds: [],
          shadowedLineIds: [],
          updatedAt: now,
        };
        const nextDictated =
          kind === 'dictation'
            ? Array.from(new Set([...cur.dictatedLineIds, lineId]))
            : cur.dictatedLineIds;
        const nextShadowed =
          kind === 'shadowing'
            ? Array.from(new Set([...cur.shadowedLineIds, lineId]))
            : cur.shadowedLineIds;
        return {
          ...prev,
          listeningProgress: {
            ...prev.listeningProgress,
            [videoId]: {
              ...cur,
              dictatedLineIds: nextDictated,
              shadowedLineIds: nextShadowed,
              updatedAt: now,
            },
          },
          updatedAt: now,
        };
      });
    },
    []
  );

  const saveListeningQuizScore = useCallback((videoId: string, scorePct: number) => {
    const now = new Date().toISOString();
    setState((prev) => {
      const cur = prev.listeningProgress[videoId] ?? {
        videoId,
        dictatedLineIds: [],
        shadowedLineIds: [],
        updatedAt: now,
      };
      return {
        ...prev,
        listeningProgress: {
          ...prev.listeningProgress,
          [videoId]: {
            ...cur,
            quizScorePct: scorePct,
            updatedAt: now,
          },
        },
        updatedAt: now,
      };
    });
  }, []);

  const setListeningVideoStatus = useCallback(
    (videoId: string, status: ListeningLessonStatus) => {
      const now = new Date().toISOString();
      setState((prev) => {
        const cur = prev.listeningProgress[videoId] ?? {
          videoId,
          dictatedLineIds: [],
          shadowedLineIds: [],
          updatedAt: now,
        };
        return {
          ...prev,
          listeningProgress: {
            ...prev.listeningProgress,
            [videoId]: {
              ...cur,
              status,
              updatedAt: now,
            },
          },
          updatedAt: now,
        };
      });
    },
    []
  );

  const updateSettings = useCallback((patch: Partial<UserSettings>) => {
    setState((prev) => ({
      ...prev,
      settings: { ...prev.settings, ...patch },
      updatedAt: new Date().toISOString(),
    }));
  }, []);

  const exportBackup = useCallback(() => {
    exportStateAsJson(state);
  }, [state]);

  const importBackup = useCallback((rawJson: string) => {
    const parsed = parseImportedBackupJson(rawJson);
    setState(parsed);
  }, []);

  const startTodaySession = useCallback(() => {
    setFlashcardMode('today');
    setReviewSubMode('flashcard');
    setReviewFocusActive(true);
    setSelectedTopicId('all');
    setActiveTab('flashcards');
  }, []);

  const openTopicReview = useCallback((topicId: string) => {
    setFlashcardMode('topic');
    setReviewSubMode('flashcard');
    setReviewFocusActive(true);
    setSelectedTopicId(topicId);
    setActiveTab('flashcards');
  }, []);

  const openReviewSchedule = useCallback((options?: Omit<ScheduleDeepLink, 'nonce'>) => {
    if (options) {
      setScheduleDeepLink({
        ...options,
        nonce: Date.now(),
      });
    }
    setReviewSubMode('schedule');
    setReviewFocusActive(false);
    setActiveTab('flashcards');
  }, []);

  const clearScheduleDeepLink = useCallback(() => {
    setScheduleDeepLink(null);
  }, []);

  const clearPracticeDeepLink = useCallback(() => {
    setPracticeDeepLink(null);
  }, []);

  const launchStudyTask = useCallback((task: StudyPlanTask) => {
    if (task.pillar === 'flashcard') {
      const validReviewModes: Exclude<ReviewSubMode, 'schedule'>[] = [
        'flashcard',
        'combined',
        'speaking',
        'ielts-dialogue',
        'grammar',
        'reading-cloze',
        'test',
        'dictation',
      ];
      const chosenMode = validReviewModes.includes(
        task.subMode as Exclude<ReviewSubMode, 'schedule'>
      )
        ? (task.subMode as Exclude<ReviewSubMode, 'schedule'>)
        : 'flashcard';

      const hasTopic =
        task.targetId &&
        task.targetId !== 'today' &&
        task.targetId !== 'all' &&
        stateRef.current.topics.some((t) => t.id === task.targetId);

      if (hasTopic && task.targetId) {
        setFlashcardMode('topic');
        setSelectedTopicId(task.targetId);
      } else {
        setFlashcardMode('today');
        setSelectedTopicId('all');
      }
      setReviewSubMode(chosenMode);
      setReviewFocusActive(true);
      setActiveTab('flashcards');
      return;
    }

    if (task.pillar === 'thinking') {
      if (task.targetId) {
        setPracticeDeepLink({
          thinkingSessionId: task.targetId,
          nonce: Date.now(),
        });
      }
      setPracticeMainTab('thinking');
      setActiveTab('practice');
      return;
    }

    if (task.pillar === 'translation') {
      if (task.targetId) {
        setPracticeDeepLink({
          translationTargetId: task.targetId,
          nonce: Date.now(),
        });
      }
      setPracticeMainTab('translation');
      setActiveTab('practice');
      return;
    }

    if (task.pillar === 'listening') {
      const validListeningModes: ListeningModeTab[] = [
        'dictation',
        'shadowing',
        'quiz',
        'subtitles',
      ];
      const chosenListeningMode = validListeningModes.includes(task.subMode as ListeningModeTab)
        ? (task.subMode as ListeningModeTab)
        : 'dictation';
      if (task.targetId) {
        setPracticeDeepLink({
          listeningVideoId: task.targetId,
          listeningMode: chosenListeningMode,
          nonce: Date.now(),
        });
      }
      setActiveTab('listening');
    }
  }, []);

  const clearLibraryDeepLink = useCallback(() => {
    setLibraryDeepLink(null);
  }, []);

  const openLibraryEditor = useCallback(
    (options?: {
      subTab?: 'topics' | 'cards';
      topicId?: string;
      editCardId?: string;
      openNewCard?: boolean;
    }) => {
      if (options?.topicId) {
        setSelectedTopicId(options.topicId);
      }
      setLibraryDeepLink({
        subTab: options?.subTab ?? 'cards',
        topicId: options?.topicId,
        editCardId: options?.editCardId,
        openNewCard: options?.openNewCard,
        nonce: Date.now(),
      });
      setActiveTab('library');
    },
    []
  );

  const openPracticeSkill = useCallback(
    (target: PracticeSubTab | 'thinking' | 'translation' | 'listening', topicId?: string) => {
      if (topicId) setSelectedTopicId(topicId);
      if (target === 'listening') {
        setActiveTab('listening');
        return;
      }
      if (target === 'thinking' || target === 'translation') {
        setPracticeMainTab(target);
        setActiveTab('practice');
        return;
      }

      // Route 7 skills cleanly into Ôn thẻ
      const modeMap: Record<PracticeSubTab, ReviewSubMode> = {
        learn: 'combined',
        speaking: 'speaking',
        conversation: 'ielts-dialogue',
        grammar: 'grammar',
        reading: 'reading-cloze',
        game: 'test',
        dictation: 'dictation',
      };
      setFlashcardMode('topic');
      setReviewSubMode(modeMap[target]);
      setReviewFocusActive(true);
      setActiveTab('flashcards');
    },
    []
  );

  const resetToSampleData = useCallback(() => {
    const fresh = createInitialSeedState();
    setState((prev) => ({
      ...fresh,
      settings: prev.settings,
      updatedAt: new Date().toISOString(),
    }));
  }, []);

  const value: AppContextValue = {
    state,
    activeTab,
    setActiveTab,
    selectedCourseId,
    setSelectedCourseId,
    selectedTopicId,
    setSelectedTopicId,
    libraryDeepLink,
    clearLibraryDeepLink,
    openLibraryEditor,
    scheduleDeepLink,
    clearScheduleDeepLink,
    practiceDeepLink,
    clearPracticeDeepLink,
    flashcardMode,
    setFlashcardMode,
    reviewSubMode,
    setReviewSubMode,
    reviewFocusActive,
    setReviewFocusActive,
    practiceMainTab,
    setPracticeMainTab,
    practiceSubTab,
    setPracticeSubTab,
    startTodaySession,
    openTopicReview,
    openReviewSchedule,
    openPracticeSkill,
    user,
    isSupabaseConfigured: supabaseConfig.isConfigured,
    lanSyncConnected,
    syncStatus,
    signInWithEmail,
    signUpWithEmail,
    signOut,
    syncNow,
    pullNow,
    syncLanNow,
    addCourse,
    addTopic,
    updateTopic,
    updateTopicSrsSchedule,
    scheduleTopicForDate,
    autoOptimizeSrsSchedule,
    applyGlobalSrsSchedule,
    addStudyTask,
    updateStudyTask,
    toggleStudyTaskDone,
    deleteStudyTask,
    generateBalancedDailyTasks,
    launchStudyTask,
    deleteTopic,
    addCard,
    addCardsBulk,
    updateCard,
    moveCardsToTopic,
    deleteCardsBulk,
    resetCardSrs,
    deleteCard,
    reviewCard,
    logPractice,
    createThinkingSession,
    updateThinkingSession,
    deleteThinkingSession,
    addCustomClozeItem,
    deleteCustomClozeItem,
    addReadingPassage,
    addCustomTranslationParagraph,
    deleteCustomTranslationParagraph,
    markTranslationCompleted,
    addBilingualArticle,
    deleteBilingualArticle,
    addListeningVideo,
    deleteListeningVideo,
    saveListeningQuiz,
    markListeningLineDone,
    saveListeningQuizScore,
    setListeningVideoStatus,
    updateSettings,
    exportBackup,
    importBackup,
    resetToSampleData,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
};

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error('useApp must be used inside AppProvider');
  }
  return ctx;
}
