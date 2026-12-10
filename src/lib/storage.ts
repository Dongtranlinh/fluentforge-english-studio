import { SupabaseClient } from '@supabase/supabase-js';
import { AppDataState } from '../types';
import { createInitialSeedState } from '../data/seedData';
import { getBangkokDateString } from './time';

const STORAGE_KEY = 'fluentforge_english_studio_v1';

export function normalizeAppState(candidate: Partial<AppDataState>): AppDataState {
  const seed = createInitialSeedState();
  const courses =
    Array.isArray(candidate.courses) && candidate.courses.length > 0
      ? candidate.courses
      : seed.courses;
  const fallbackCourseId = courses[0]?.id ?? 'course-english';

  const topics = (Array.isArray(candidate.topics) ? candidate.topics : seed.topics).map((t) => ({
    ...t,
    courseId: t.courseId || fallbackCourseId,
    category:
      t.category === 'core' ||
      t.category === 'custom' ||
      t.category === 'thinking-studio' ||
      t.category === 'translation' ||
      t.category === 'listening'
        ? t.category
        : ('custom' as const),
    srsSchedule: t.srsSchedule
      ? {
          ...t.srsSchedule,
          studyDays:
            Array.isArray(t.srsSchedule.studyDays) && t.srsSchedule.studyDays.length > 0
              ? t.srsSchedule.studyDays
              : [0, 1, 2, 3, 4, 5, 6],
          startDate:
            typeof t.srsSchedule.startDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(t.srsSchedule.startDate)
              ? t.srsSchedule.startDate
              : undefined,
          startTime:
            typeof t.srsSchedule.startTime === 'string' && /^\d{2}:\d{2}$/.test(t.srsSchedule.startTime)
              ? t.srsSchedule.startTime
              : undefined,
          pinnedDates: Array.isArray(t.srsSchedule.pinnedDates)
            ? t.srsSchedule.pinnedDates.filter((d): d is string => typeof d === 'string')
            : undefined,
          skippedDates: Array.isArray(t.srsSchedule.skippedDates)
            ? t.srsSchedule.skippedDates.filter((d): d is string => typeof d === 'string')
            : undefined,
        }
      : undefined,
  }));

  const validTopicIds = new Set(topics.map((t) => t.id));
  const cards = (Array.isArray(candidate.cards) ? candidate.cards : seed.cards)
    .filter((c) => validTopicIds.has(c.topicId))
    .map((c) => ({
      ...c,
      phonetic: c.phonetic ?? '',
      partOfSpeech: c.partOfSpeech ?? '',
      definitionEn: c.definitionEn ?? '',
      meaning: c.meaning ?? '',
      example: c.example ?? '',
      exampleTranslation: c.exampleTranslation ?? '',
      collocations: Array.isArray(c.collocations) ? c.collocations : [],
      synonyms: Array.isArray(c.synonyms) ? c.synonyms : [],
    }));

  const validCardIds = new Set(cards.map((c) => c.id));
  const topicCourseMap = new Map(topics.map((t) => [t.id, t.courseId]));
  const practiceLogs = (
    Array.isArray(candidate.practiceLogs) ? candidate.practiceLogs : []
  )
    .filter((log) => {
      if (log.topicId && !validTopicIds.has(log.topicId)) return false;
      if (log.cardId && !validCardIds.has(log.cardId)) return false;
      return true;
    })
    .map((log) => ({
      ...log,
      date: log.createdAt ? getBangkokDateString(log.createdAt) : log.date,
      courseId: (log.topicId ? topicCourseMap.get(log.topicId) : undefined) ?? log.courseId,
    }));

  const filterByValidTopic = <T extends { topicId: string }>(arr: T[]): T[] =>
    arr.filter((item) => item.topicId === 'all' || validTopicIds.has(item.topicId));

  return {
    ...seed,
    ...candidate,
    courses,
    topics,
    cards,
    thinkingSessions: (Array.isArray(candidate.thinkingSessions) ? candidate.thinkingSessions : []).map(
      (s) => ({
        ...s,
        status:
          s.status === 'completed' || s.status === 'archived' || s.status === 'in-progress'
            ? s.status
            : ('in-progress' as const),
        annotations: Array.isArray(s.annotations) ? s.annotations : [],
      })
    ),
    practiceLogs,
    conversations: filterByValidTopic(
      Array.isArray(candidate.conversations) ? candidate.conversations : seed.conversations
    ),
    grammarLessons: filterByValidTopic(
      Array.isArray(candidate.grammarLessons) ? candidate.grammarLessons : seed.grammarLessons
    ),
    readingPassages: filterByValidTopic(
      Array.isArray(candidate.readingPassages) ? candidate.readingPassages : seed.readingPassages
    ),
    ieltsDialogues: filterByValidTopic(
      Array.isArray(candidate.ieltsDialogues) ? candidate.ieltsDialogues : seed.ieltsDialogues
    ),
    customClozeItems: filterByValidTopic(
      Array.isArray(candidate.customClozeItems)
        ? candidate.customClozeItems
        : seed.customClozeItems
    ),
    dictationItems: filterByValidTopic(
      Array.isArray(candidate.dictationItems) ? candidate.dictationItems : seed.dictationItems
    ),
    translationSentences: Array.isArray(candidate.translationSentences)
      ? candidate.translationSentences
      : seed.translationSentences,
    translationParagraphs: Array.isArray(candidate.translationParagraphs)
      ? candidate.translationParagraphs
      : seed.translationParagraphs,
    completedTranslationIds: Array.isArray(candidate.completedTranslationIds)
      ? candidate.completedTranslationIds
      : [],
    bilingualArticles: Array.isArray(candidate.bilingualArticles)
      ? candidate.bilingualArticles
      : seed.bilingualArticles,
    listeningVideos: Array.isArray(candidate.listeningVideos) && candidate.listeningVideos.length > 0
      ? candidate.listeningVideos
      : seed.listeningVideos,
    listeningProgress:
      candidate.listeningProgress && typeof candidate.listeningProgress === 'object'
        ? candidate.listeningProgress
        : {},
    studyTasks: (Array.isArray(candidate.studyTasks) ? candidate.studyTasks : [])
      .filter((task) => Boolean(task && typeof task.id === 'string' && typeof task.title === 'string'))
      .map((task) => ({
        ...task,
        pillar:
          task.pillar === 'flashcard' ||
          task.pillar === 'thinking' ||
          task.pillar === 'translation' ||
          task.pillar === 'listening'
            ? task.pillar
            : ('flashcard' as const),
        date:
          typeof task.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(task.date)
            ? task.date
            : getBangkokDateString(),
        startTime:
          typeof task.startTime === 'string' && /^\d{2}:\d{2}$/.test(task.startTime)
            ? task.startTime
            : undefined,
        durationMin:
          typeof task.durationMin === 'number' && task.durationMin > 0
            ? Math.min(240, Math.round(task.durationMin))
            : 15,
        repeatDays: Array.isArray(task.repeatDays)
          ? task.repeatDays.filter((d): d is number => typeof d === 'number' && d >= 0 && d <= 6)
          : undefined,
        completedDates: Array.isArray(task.completedDates)
          ? task.completedDates.filter((d): d is string => typeof d === 'string')
          : [],
        createdAt: typeof task.createdAt === 'string' ? task.createdAt : new Date().toISOString(),
        updatedAt: typeof task.updatedAt === 'string' ? task.updatedAt : new Date().toISOString(),
      })),
    settings: {
      ...seed.settings,
      ...(candidate.settings ?? {}),
      personalName:
        typeof candidate.settings?.personalName === 'string'
          ? candidate.settings.personalName
          : seed.settings.personalName,
      dailyNewLimit:
        typeof candidate.settings?.dailyNewLimit === 'number' && candidate.settings.dailyNewLimit > 0
          ? candidate.settings.dailyNewLimit
          : seed.settings.dailyNewLimit,
    },
    updatedAt: candidate.updatedAt ?? new Date().toISOString(),
  };
}

export function loadLocalState(): AppDataState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const seed = createInitialSeedState();
      saveLocalState(seed);
      return seed;
    }
    const parsed = JSON.parse(raw) as Partial<AppDataState>;
    return normalizeAppState(parsed);
  } catch {
    return createInitialSeedState();
  }
}

export function saveLocalState(state: AppDataState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (err) {
    console.error('Failed to save to localStorage:', err);
  }
}

export function exportStateAsJson(state: AppDataState): void {
  const payload = {
    app: 'FluentForge-English-Studio',
    exportedAt: new Date().toISOString(),
    version: 1,
    data: state,
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const dateTag = new Date().toISOString().slice(0, 10);
  a.href = url;
  a.download = `english-studio-backup-${dateTag}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function parseImportedBackupJson(rawText: string): AppDataState {
  const parsed = JSON.parse(rawText) as { data?: Partial<AppDataState> } & Partial<AppDataState>;
  const candidate = parsed.data ?? parsed;

  if (!Array.isArray(candidate.topics) || !Array.isArray(candidate.cards)) {
    throw new Error('File JSON không đúng định dạng sao lưu của FluentForge (thiếu topics hoặc cards).');
  }

  return normalizeAppState({
    ...candidate,
    updatedAt: new Date().toISOString(),
  });
}

function toSupabaseError(err: { message?: string; code?: string; hint?: string }): Error {
  const msg = err.message || 'Lỗi không xác định từ Supabase';
  if (
    msg.includes('user_workspaces') ||
    msg.includes('schema cache') ||
    err.code === '42P01' ||
    err.code === 'PGRST205'
  ) {
    return new Error(
      `Chưa tìm thấy bảng dữ liệu trên Supabase (${msg}). Hãy mở Supabase → SQL Editor → chạy toàn bộ file supabase/schema.sql.`
    );
  }
  return new Error(err.hint ? `${msg} (${err.hint})` : msg);
}

/**
 * Returns true if the workspace still matches the untouched initial seed data
 * (no reviews, no practice logs, no custom topics/cards/sessions/listening progress).
 */
export function isUntouchedSeedState(state: AppDataState): boolean {
  const seed = createInitialSeedState();
  if (state.practiceLogs.length > 0) return false;
  if ((state.studyTasks?.length ?? 0) > 0) return false;
  if (state.completedTranslationIds.length > 0) return false;
  if (Object.keys(state.listeningProgress).length > 0) return false;
  if (state.courses.length !== seed.courses.length) return false;
  if (state.topics.length !== seed.topics.length) return false;
  if (state.cards.length !== seed.cards.length) return false;
  if (state.thinkingSessions.length !== seed.thinkingSessions.length) return false;
  if (state.listeningVideos.length !== seed.listeningVideos.length) return false;
  if (state.bilingualArticles.length !== seed.bilingualArticles.length) return false;
  if (state.translationParagraphs.length !== seed.translationParagraphs.length) return false;
  if (state.translationSentences.length !== seed.translationSentences.length) return false;
  if (state.customClozeItems.length !== seed.customClozeItems.length) return false;
  if (state.topics.some((t) => Boolean(t.srsSchedule?.enabled))) return false;
  if (state.cards.some((c) => c.totalReviews > 0 || c.repetitions > 0)) return false;
  if (state.topics.some((t, i) => t.id !== seed.topics[i]?.id || t.title !== seed.topics[i]?.title)) {
    return false;
  }
  if (state.thinkingSessions.some((s) => Boolean(s.speakTranscript || s.rewriteText))) {
    return false;
  }
  return true;
}

/**
 * Lightweight check for the remote workspace `updated_at` timestamp.
 */
export async function fetchRemoteWorkspaceTimestamp(
  client: SupabaseClient,
  userId: string
): Promise<string | null> {
  const { data, error } = await client
    .from('user_workspaces')
    .select('updated_at')
    .eq('user_id', userId)
    .maybeSingle();

  if (error) {
    throw toSupabaseError(error);
  }
  return typeof data?.updated_at === 'string' ? data.updated_at : null;
}

/**
 * Syncs full user workspace state with Supabase (`user_workspaces` table).
 * Also mirrors topics, vocab_cards, and thinking_sessions into relational tables for SQL querying.
 */
export async function pullStateFromSupabase(
  client: SupabaseClient,
  userId: string
): Promise<AppDataState | null> {
  const { data, error } = await client
    .from('user_workspaces')
    .select('state_json, updated_at')
    .eq('user_id', userId)
    .maybeSingle();

  if (error) {
    throw toSupabaseError(error);
  }

  if (!data?.state_json) {
    return null;
  }

  const remote = data.state_json as Partial<AppDataState>;
  return normalizeAppState({
    ...remote,
    updatedAt: data.updated_at ?? remote.updatedAt ?? new Date().toISOString(),
  });
}

export async function pushStateToSupabase(
  client: SupabaseClient,
  userId: string,
  state: AppDataState
): Promise<string> {
  const syncStamp = new Date().toISOString();
  // Never store sensitive local-only keys in remote snapshot unless desired; strip geminiApiKey for safety
  const sanitizedState: AppDataState = {
    ...state,
    updatedAt: state.updatedAt || syncStamp,
    settings: {
      ...state.settings,
      geminiApiKey: '',
      customSupabaseUrl: '',
      customSupabaseAnonKey: '',
    },
  };

  const { error: workspaceErr } = await client.from('user_workspaces').upsert(
    {
      user_id: userId,
      state_json: sanitizedState,
      updated_at: syncStamp,
    },
    { onConflict: 'user_id' }
  );
  if (workspaceErr) {
    throw toSupabaseError(workspaceErr);
  }

  // Mirror core entities into relational tables (best-effort so mirror errors never block primary sync)
  try {
    const { error: topicsUpsertErr } =
      state.topics.length > 0
        ? await client.from('topics').upsert(
            state.topics.map((t) => ({
              id: t.id,
              user_id: userId,
              course_id: t.courseId,
              title: t.title,
              description: t.description,
              category: t.category,
              color: t.color,
              source_session_id: t.sourceSessionId ?? null,
              srs_schedule: t.srsSchedule ?? null,
              created_at: t.createdAt,
            })),
            { onConflict: 'id' }
          )
        : { error: null };
    if (topicsUpsertErr) {
      const topicErrMsg = topicsUpsertErr.message || '';
      if (topicErrMsg.includes('srs_schedule') || topicsUpsertErr.code === 'PGRST204') {
        const { error: legacyTopicErr } = await client.from('topics').upsert(
          state.topics.map((t) => ({
            id: t.id,
            user_id: userId,
            course_id: t.courseId,
            title: t.title,
            description: t.description,
            category: t.category,
            color: t.color,
            source_session_id: t.sourceSessionId ?? null,
            created_at: t.createdAt,
          })),
          { onConflict: 'id' }
        );
        if (legacyTopicErr) throw toSupabaseError(legacyTopicErr);
      } else {
        throw toSupabaseError(topicsUpsertErr);
      }
    }

  const { data: remoteTopics } = await client.from('topics').select('id').eq('user_id', userId);
  if (remoteTopics) {
    const localTopicIds = new Set(state.topics.map((t) => t.id));
    const removedTopicIds = remoteTopics.map((r) => r.id as string).filter((id) => !localTopicIds.has(id));
    if (removedTopicIds.length > 0) {
      await client.from('topics').delete().eq('user_id', userId).in('id', removedTopicIds);
    }
  }

  const { error: cardsUpsertErr } =
    state.cards.length > 0
      ? await client.from('vocab_cards').upsert(
          state.cards.map((c) => ({
            id: c.id,
            user_id: userId,
            topic_id: c.topicId,
            word: c.word,
            phonetic: c.phonetic,
            part_of_speech: c.partOfSpeech,
            definition_en: c.definitionEn ?? '',
            meaning: c.meaning,
            example: c.example,
            example_translation: c.exampleTranslation,
            collocations: c.collocations,
            synonyms: c.synonyms ?? [],
            ease_factor: c.easeFactor,
            interval_days: c.interval,
            repetitions: c.repetitions,
            next_review_at: c.nextReviewAt,
            total_reviews: c.totalReviews,
            correct_count: c.correctCount,
            created_at: c.createdAt,
          })),
          { onConflict: 'id' }
        )
      : { error: null };
  if (cardsUpsertErr) {
    // Graceful fallback if user hasn't run updated schema.sql yet (user_workspaces.state_json still has full data)
    const msg = cardsUpsertErr.message || '';
    if (msg.includes('definition_en') || msg.includes('synonyms') || cardsUpsertErr.code === 'PGRST204') {
      const { error: legacyErr } = await client.from('vocab_cards').upsert(
        state.cards.map((c) => ({
          id: c.id,
          user_id: userId,
          topic_id: c.topicId,
          word: c.word,
          phonetic: c.phonetic,
          part_of_speech: c.partOfSpeech,
          meaning: c.meaning,
          example: c.example,
          example_translation: c.exampleTranslation,
          collocations: c.collocations,
          ease_factor: c.easeFactor,
          interval_days: c.interval,
          repetitions: c.repetitions,
          next_review_at: c.nextReviewAt,
          total_reviews: c.totalReviews,
          correct_count: c.correctCount,
          created_at: c.createdAt,
        })),
        { onConflict: 'id' }
      );
      if (legacyErr) throw toSupabaseError(legacyErr);
    } else {
      throw toSupabaseError(cardsUpsertErr);
    }
  }

  const { data: remoteCards } = await client.from('vocab_cards').select('id').eq('user_id', userId);
  if (remoteCards) {
    const localCardIds = new Set(state.cards.map((c) => c.id));
    const removedCardIds = remoteCards.map((r) => r.id as string).filter((id) => !localCardIds.has(id));
    if (removedCardIds.length > 0) {
      await client.from('vocab_cards').delete().eq('user_id', userId).in('id', removedCardIds);
    }
  }

  const { error: sessionsUpsertErr } =
    state.thinkingSessions.length > 0
      ? await client.from('thinking_sessions').upsert(
          state.thinkingSessions.map((s) => ({
            id: s.id,
            user_id: userId,
            title: s.title,
            source_type: s.sourceType,
            source_url: s.sourceUrl,
            content_text: s.contentText,
            linked_topic_id: s.linkedTopicId,
            speak_transcript: s.speakTranscript,
            speak_duration_sec: s.speakDurationSec,
            rewrite_text: s.rewriteText,
            ai_feedback: s.aiFeedback ?? null,
            created_at: s.createdAt,
            updated_at: s.updatedAt,
          })),
          { onConflict: 'id' }
        )
      : { error: null };
  if (sessionsUpsertErr) {
    throw toSupabaseError(sessionsUpsertErr);
  }

  const { data: remoteSessions } = await client
    .from('thinking_sessions')
    .select('id')
    .eq('user_id', userId);
  if (remoteSessions) {
    const localSessionIds = new Set(state.thinkingSessions.map((s) => s.id));
    const removedSessionIds = remoteSessions
      .map((r) => r.id as string)
      .filter((id) => !localSessionIds.has(id));
    if (removedSessionIds.length > 0) {
      await client
        .from('thinking_sessions')
        .delete()
        .eq('user_id', userId)
        .in('id', removedSessionIds);
    }
  }

  // Optional study_tasks mirror (silently skipped if user hasn't added study_tasks table yet)
  if (Array.isArray(state.studyTasks)) {
    const { error: tasksUpsertErr } =
      state.studyTasks.length > 0
        ? await client.from('study_tasks').upsert(
            state.studyTasks.map((task) => ({
              id: task.id,
              user_id: userId,
              title: task.title,
              pillar: task.pillar,
              date: task.date,
              start_time: task.startTime ?? null,
              duration_min: task.durationMin,
              target_id: task.targetId ?? null,
              sub_mode: task.subMode ?? null,
              notes: task.notes ?? null,
              repeat_days: task.repeatDays ?? [],
              completed_dates: task.completedDates ?? [],
              created_at: task.createdAt,
              updated_at: task.updatedAt,
            })),
            { onConflict: 'id' }
          )
        : { error: null };
    if (!tasksUpsertErr) {
      const { data: remoteTasks } = await client
        .from('study_tasks')
        .select('id')
        .eq('user_id', userId);
      if (remoteTasks) {
        const localTaskIds = new Set(state.studyTasks.map((t) => t.id));
        const removedTaskIds = remoteTasks
          .map((r) => r.id as string)
          .filter((id) => !localTaskIds.has(id));
        if (removedTaskIds.length > 0) {
          await client
            .from('study_tasks')
            .delete()
            .eq('user_id', userId)
            .in('id', removedTaskIds);
        }
      }
    }
  }
  } catch (mirrorErr) {
    console.warn('Supabase relational mirror sync skipped:', mirrorErr);
  }

  return syncStamp;
}
