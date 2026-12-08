import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { User } from '@supabase/supabase-js';
import {
  AppDataState,
  BilingualArticleItem,
  Course,
  CustomClozeItem,
  MainTab,
  MistakeDetail,
  PartOfSpeech,
  PracticeLog,
  PracticeMainTab,
  PracticeMode,
  PracticeSubTab,
  ReviewSubMode,
  SrsQuality,
  ThinkingSession,
  ThinkingSourceType,
  Topic,
  TranslationParagraphItem,
  UserSettings,
  VocabCard,
} from '../types';
import { calculateNextReview } from '../lib/srs';
import { getBangkokDateString } from '../lib/time';
import { getSupabaseClient, getSupabaseConfig } from '../lib/supabase';
import {
  exportStateAsJson,
  loadLocalState,
  parseImportedBackupJson,
  pullStateFromSupabase,
  pushStateToSupabase,
  saveLocalState,
} from '../lib/storage';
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

interface AppContextValue {
  state: AppDataState;
  activeTab: MainTab;
  setActiveTab: (tab: MainTab) => void;
  selectedCourseId: string;
  setSelectedCourseId: (id: string) => void;
  selectedTopicId: string;
  setSelectedTopicId: (id: string) => void;
  flashcardMode: 'today' | 'topic';
  setFlashcardMode: (mode: 'today' | 'topic') => void;
  reviewSubMode: ReviewSubMode;
  setReviewSubMode: (mode: ReviewSubMode) => void;
  practiceMainTab: PracticeMainTab;
  setPracticeMainTab: (tab: PracticeMainTab) => void;
  practiceSubTab: PracticeSubTab;
  setPracticeSubTab: (tab: PracticeSubTab) => void;
  startTodaySession: () => void;
  openTopicReview: (topicId: string) => void;
  openPracticeSkill: (subTab: PracticeSubTab | 'thinking' | 'translation', topicId?: string) => void;
  user: User | null;
  isSupabaseConfigured: boolean;
  syncStatus: SyncStatus;
  signInWithEmail: (email: string, password: string) => Promise<void>;
  signUpWithEmail: (email: string, password: string) => Promise<string>;
  signOut: () => Promise<void>;
  syncNow: () => Promise<void>;
  addCourse: (input: { title: string; description?: string; color?: string }) => Course;
  addTopic: (input: {
    title: string;
    description: string;
    courseId?: string;
    color?: string;
    category?: Topic['category'];
  }) => Topic;
  deleteTopic: (topicId: string) => void;
  addCard: (input: {
    topicId: string;
    word: string;
    phonetic?: string;
    partOfSpeech?: PartOfSpeech;
    meaning: string;
    example?: string;
    exampleTranslation?: string;
    collocations?: string[];
    notes?: string;
  }) => VocabCard;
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
  const [state, setState] = useState<AppDataState>(() => loadLocalState());
  const [activeTab, setActiveTab] = useState<MainTab>('dashboard');
  const [selectedCourseId, setSelectedCourseId] = useState<string>('all');
  const [selectedTopicId, setSelectedTopicId] = useState<string>('all');
  const [flashcardMode, setFlashcardMode] = useState<'today' | 'topic'>('today');
  const [reviewSubMode, setReviewSubMode] = useState<ReviewSubMode>('flashcard');
  const [practiceMainTab, setPracticeMainTab] = useState<PracticeMainTab>('translation');
  const [practiceSubTab, setPracticeSubTab] = useState<PracticeSubTab>('learn');
  const [user, setUser] = useState<User | null>(null);
  const [syncStatus, setSyncStatus] = useState<SyncStatus>({
    mode: 'local',
    isSyncing: false,
    lastSyncedAt: null,
    error: null,
  });
  const skipNextAutoPushRef = useRef(false);
  const hasPulledInitialRef = useRef(false);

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

  // Pull from Supabase automatically upon login
  useEffect(() => {
    if (!supabase || !user) {
      hasPulledInitialRef.current = false;
      return;
    }
    let active = true;
    setSyncStatus((prev) => ({ ...prev, isSyncing: true, error: null }));

    pullStateFromSupabase(supabase, user.id)
      .then(async (remote) => {
        if (!active) return;
        hasPulledInitialRef.current = true;
        if (remote) {
          setState((local) => {
            const localTime = new Date(local.updatedAt).getTime();
            const remoteTime = new Date(remote.updatedAt).getTime();
            if (remoteTime >= localTime) {
              skipNextAutoPushRef.current = true;
              return {
                ...remote,
                settings: {
                  ...remote.settings,
                  geminiApiKey: local.settings.geminiApiKey,
                  customSupabaseUrl: local.settings.customSupabaseUrl,
                  customSupabaseAnonKey: local.settings.customSupabaseAnonKey,
                },
              };
            }
            return local;
          });
        } else {
          // Brand-new cloud account: push initial local workspace immediately
          await pushStateToSupabase(supabase, user.id, state);
        }
        if (!active) return;
        setSyncStatus({
          mode: 'cloud',
          isSyncing: false,
          lastSyncedAt: new Date().toISOString(),
          error: null,
        });
      })
      .catch((err: unknown) => {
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
      });

    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [supabase, user]);

  const syncNow = useCallback(async () => {
    if (!supabase || !user) {
      throw new Error('Bạn chưa đăng nhập Supabase.');
    }
    setSyncStatus((prev) => ({ ...prev, isSyncing: true, error: null }));
    try {
      await pushStateToSupabase(supabase, user.id, state);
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
  }, [supabase, user, state]);

  // Fast debounced auto-push whenever local state changes while logged into Supabase
  useEffect(() => {
    if (!supabase || !user || !hasPulledInitialRef.current) return;
    if (skipNextAutoPushRef.current) {
      skipNextAutoPushRef.current = false;
      return;
    }

    const timer = window.setTimeout(() => {
      setSyncStatus((prev) => ({ ...prev, isSyncing: true, error: null }));
      pushStateToSupabase(supabase, user.id, state)
        .then(() => {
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
        });
    }, 600);

    return () => window.clearTimeout(timer);
  }, [supabase, user, state]);

  const signInWithEmail = useCallback(
    async (email: string, password: string) => {
      if (!supabase) throw new Error('Chưa cấu hình Supabase URL & Anon Key.');
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) throw error;
    },
    [supabase]
  );

  const signUpWithEmail = useCallback(
    async (email: string, password: string) => {
      if (!supabase) throw new Error('Chưa cấu hình Supabase URL & Anon Key.');
      const { data, error } = await supabase.auth.signUp({ email, password });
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

  const deleteTopic = useCallback((topicId: string) => {
    setState((prev) => ({
      ...prev,
      topics: prev.topics.filter((t) => t.id !== topicId),
      cards: prev.cards.filter((c) => c.topicId !== topicId),
      updatedAt: new Date().toISOString(),
    }));
  }, []);

  const addCard = useCallback(
    (input: {
      topicId: string;
      word: string;
      phonetic?: string;
      partOfSpeech?: PartOfSpeech;
      meaning: string;
      example?: string;
      exampleTranslation?: string;
      collocations?: string[];
      notes?: string;
    }) => {
      const now = new Date().toISOString();
      const newCard: VocabCard = {
        id: makeId('card'),
        topicId: input.topicId,
        word: input.word.trim(),
        phonetic: input.phonetic?.trim() || '',
        partOfSpeech: input.partOfSpeech ?? 'noun',
        meaning: input.meaning.trim(),
        example: input.example?.trim() || '',
        exampleTranslation: input.exampleTranslation?.trim() || '',
        collocations: input.collocations ?? [],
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

  const deleteCard = useCallback((cardId: string) => {
    setState((prev) => ({
      ...prev,
      cards: prev.cards.filter((c) => c.id !== cardId),
      updatedAt: new Date().toISOString(),
    }));
  }, []);

  const reviewCard = useCallback((cardId: string, quality: SrsQuality, durationSec?: number) => {
    const now = new Date().toISOString();
    const today = getBangkokDateString(now);
    setState((prev) => {
      const target = prev.cards.find((c) => c.id === cardId);
      if (!target) return prev;
      const updated = calculateNextReview(target, quality);
      const topic = prev.topics.find((t) => t.id === target.topicId);
      const isCorrect = quality >= 3;
      const log: PracticeLog = {
        id: makeId('log'),
        date: today,
        mode: 'flashcard',
        courseId: topic?.courseId,
        topicId: target.topicId,
        cardId: target.id,
        quality,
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
    setSelectedTopicId('all');
    setActiveTab('flashcards');
  }, []);

  const openTopicReview = useCallback((topicId: string) => {
    setFlashcardMode('topic');
    setReviewSubMode('flashcard');
    setSelectedTopicId(topicId);
    setActiveTab('flashcards');
  }, []);

  const openPracticeSkill = useCallback(
    (target: PracticeSubTab | 'thinking' | 'translation', topicId?: string) => {
      if (topicId) setSelectedTopicId(topicId);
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
      setActiveTab('flashcards');
    },
    []
  );

  const resetToSampleData = useCallback(() => {
    const fresh = createInitialSeedState();
    setState((prev) => ({
      ...fresh,
      settings: prev.settings,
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
    flashcardMode,
    setFlashcardMode,
    reviewSubMode,
    setReviewSubMode,
    practiceMainTab,
    setPracticeMainTab,
    practiceSubTab,
    setPracticeSubTab,
    startTodaySession,
    openTopicReview,
    openPracticeSkill,
    user,
    isSupabaseConfigured: supabaseConfig.isConfigured,
    syncStatus,
    signInWithEmail,
    signUpWithEmail,
    signOut,
    syncNow,
    addCourse,
    addTopic,
    deleteTopic,
    addCard,
    deleteCard,
    reviewCard,
    logPractice,
    createThinkingSession,
    updateThinkingSession,
    deleteThinkingSession,
    addCustomClozeItem,
    deleteCustomClozeItem,
    addCustomTranslationParagraph,
    deleteCustomTranslationParagraph,
    markTranslationCompleted,
    addBilingualArticle,
    deleteBilingualArticle,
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
