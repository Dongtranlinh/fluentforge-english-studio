import {
  AppDataState,
  Course,
  PracticeLog,
  PracticeMode,
  PracticeSubTab,
  Topic,
  TopicCategory,
  TopicGroupKey,
  VocabCard,
} from '../types';
import {
  DEFAULT_STUDY_DAYS,
  getCardDueDateBangkok,
  getCardStage,
  isCardDueTodayBangkok,
  isCardMastered,
  isCardOverdue,
  snapDateToStudyDays,
} from './srs';
import {
  addDaysToBangkokDate,
  getBangkokDateString,
  getBangkokWeekdayIndex,
  getStartOfBangkokWeekDateString,
} from './time';

export type TopicUrgencyStatus = 'Quá hạn' | 'Hôm nay' | 'Sắp tới' | 'Ổn';

export interface TopicRowSummary {
  topic: Topic;
  course: Course | undefined;
  totalCards: number;
  newCount: number;
  learningCount: number;
  masteredCount: number;
  overdueCount: number;
  dueTodayCount: number;
  nextDueDays: number | null;
  retentionPct: number | null;
  status: TopicUrgencyStatus;
  urgencyRank: number;
}

export interface SkillPerformance {
  mode: PracticeSubTab | 'thinking' | 'translation';
  label: string;
  accuracy: number | null;
  attempts: number;
  trend: 'up' | 'down' | 'flat' | 'none';
}

export interface RepeatedMistakeItem {
  key: string;
  target: string;
  attempt: string;
  reason: string;
  mode: PracticeSubTab | 'thinking' | 'translation' | 'listening' | 'flashcard';
  topicId?: string;
  count: number;
  lastSeenAt: string;
}

const SKILL_LABELS: Record<PracticeSubTab | 'thinking' | 'translation' | 'listening', string> = {
  learn: 'Kết hợp / Ghi nhớ',
  speaking: 'Speaking',
  conversation: 'Hội thoại',
  grammar: 'Dịch câu',
  reading: 'Đọc hiểu',
  game: 'Test / Game',
  dictation: 'Nghe Chép',
  translation: 'Luyện dịch',
  thinking: 'Luyện tư duy',
  listening: 'Luyện nghe',
};

export function getSkillLabel(
  mode: PracticeSubTab | 'thinking' | 'translation' | 'listening' | 'flashcard'
): string {
  if (mode === 'flashcard') return 'Ôn thẻ SRS';
  return SKILL_LABELS[mode];
}

export function getScopedData(state: AppDataState, courseId: string) {
  const topics =
    courseId === 'all'
      ? state.topics
      : state.topics.filter((t) => t.courseId === courseId);
  const topicIds = new Set(topics.map((t) => t.id));
  const cards = state.cards.filter((c) => topicIds.has(c.topicId));

  // Always exclude orphaned logs whose topic or card was deleted
  const allTopicIds = new Set(state.topics.map((t) => t.id));
  const allCardIds = new Set(state.cards.map((c) => c.id));
  const logs = state.practiceLogs.filter((l) => {
    if (l.topicId && !allTopicIds.has(l.topicId)) return false;
    if (l.cardId && !allCardIds.has(l.cardId)) return false;
    if (courseId === 'all') return true;
    return l.courseId === courseId || (l.topicId ? topicIds.has(l.topicId) : false);
  });

  return { topics, topicIds, cards, logs };
}

export function buildTodaySessionQueue(
  state: AppDataState,
  courseId: string,
  todayStr = getBangkokDateString()
): {
  overdueCards: VocabCard[];
  dueReviewCards: VocabCard[];
  newToLearnCards: VocabCard[];
  allSessionCards: VocabCard[];
  estimatedMinutes: number;
} {
  const { topics, cards } = getScopedData(state, courseId);
  const topicMap = new Map(topics.map((t) => [t.id, t]));
  const todayWeekday = getBangkokWeekdayIndex(todayStr);

  const isTopicSkippedToday = (topicId: string) => {
    const sched = topicMap.get(topicId)?.srsSchedule;
    return Boolean(sched?.enabled && sched.skippedDates?.includes(todayStr));
  };

  const overdueCards = cards
    .filter((c) => !isTopicSkippedToday(c.topicId) && isCardOverdue(c, todayStr))
    .sort((a, b) => new Date(a.nextReviewAt).getTime() - new Date(b.nextReviewAt).getTime());

  const rawDueReviewCards = cards
    .filter(
      (c) =>
        !isTopicSkippedToday(c.topicId) &&
        c.totalReviews > 0 &&
        isCardDueTodayBangkok(c, todayStr) &&
        !isCardOverdue(c, todayStr)
    )
    .sort((a, b) => new Date(a.nextReviewAt).getTime() - new Date(b.nextReviewAt).getTime());

  // Respect per-topic dailyReviewLimit, studyDays, pinnedDates & skippedDates for due reviews
  const topicDueUsed = new Map<string, number>();
  const dueReviewCards = rawDueReviewCards.filter((card) => {
    const topic = topicMap.get(card.topicId);
    const sched = topic?.srsSchedule;
    if (!sched?.enabled) return true;
    const isPinnedToday = sched.pinnedDates?.includes(todayStr) ?? false;
    if (!isPinnedToday && sched.studyDays.length > 0 && !sched.studyDays.includes(todayWeekday)) {
      return false;
    }
    if (sched.dailyReviewLimit && sched.dailyReviewLimit > 0) {
      const used = topicDueUsed.get(card.topicId) ?? 0;
      if (used >= sched.dailyReviewLimit) return false;
      topicDueUsed.set(card.topicId, used + 1);
    }
    return true;
  });

  // Count new cards studied today per topic & globally (for topics without custom schedule)
  const newStudiedTodayByTopic = new Map<string, number>();
  let defaultNewStudiedToday = 0;

  for (const c of cards) {
    if (
      c.totalReviews > 0 &&
      c.lastReviewedAt &&
      getBangkokDateString(c.lastReviewedAt) === todayStr &&
      c.totalReviews === 1
    ) {
      const topic = topicMap.get(c.topicId);
      if (topic?.srsSchedule?.enabled) {
        newStudiedTodayByTopic.set(c.topicId, (newStudiedTodayByTopic.get(c.topicId) ?? 0) + 1);
      } else {
        defaultNewStudiedToday += 1;
      }
    }
  }

  let remainingDefaultAllowance = Math.max(0, (state.settings.dailyNewLimit || 10) - defaultNewStudiedToday);
  const customNewAddedByTopic = new Map<string, number>();
  const newPool = cards.filter(
    (c) => !isTopicSkippedToday(c.topicId) && getCardStage(c) === 'new' && isCardDueTodayBangkok(c, todayStr)
  );

  const newToLearnCards: VocabCard[] = [];
  for (const card of newPool) {
    const topic = topicMap.get(card.topicId);
    const sched = topic?.srsSchedule;
    if (sched?.enabled) {
      const isPinnedToday = sched.pinnedDates?.includes(todayStr) ?? false;
      if (!isPinnedToday && sched.startDate && sched.startDate > todayStr) {
        continue;
      }
      if (!isPinnedToday && sched.studyDays.length > 0 && !sched.studyDays.includes(todayWeekday)) {
        continue;
      }
      const topicLimit = sched.dailyNewLimit ?? (state.settings.dailyNewLimit || 10);
      const alreadyDone = newStudiedTodayByTopic.get(card.topicId) ?? 0;
      const added = customNewAddedByTopic.get(card.topicId) ?? 0;
      if (alreadyDone + added < topicLimit) {
        newToLearnCards.push(card);
        customNewAddedByTopic.set(card.topicId, added + 1);
      }
    } else if (remainingDefaultAllowance > 0) {
      newToLearnCards.push(card);
      remainingDefaultAllowance -= 1;
    }
  }

  const allSessionCards = [...overdueCards, ...dueReviewCards, ...newToLearnCards];

  const recentFlashcardLogs = state.practiceLogs
    .filter((l) => l.mode === 'flashcard' && typeof l.durationSec === 'number' && l.durationSec > 0)
    .slice(0, 40);
  const avgSecPerCard =
    recentFlashcardLogs.length >= 3
      ? recentFlashcardLogs.reduce((sum, l) => sum + (l.durationSec ?? 20), 0) /
        recentFlashcardLogs.length
      : 22;

  const estimatedMinutes =
    allSessionCards.length === 0
      ? 0
      : Math.max(1, Math.ceil((allSessionCards.length * avgSecPerCard) / 60));

  return {
    overdueCards,
    dueReviewCards,
    newToLearnCards,
    allSessionCards,
    estimatedMinutes,
  };
}

export interface CompletedTodayTopicSummary {
  topic: Topic;
  cards: VocabCard[];
  reviewCount: number;
}

/**
 * Returns topics and cards that the user already studied/reviewed today (Asia/Bangkok),
 * used for "Ôn lại các topic đã học hôm nay" when today's pending SRS queue is finished.
 */
export function buildTodayCompletedSummary(
  state: AppDataState,
  courseId: string,
  todayStr = getBangkokDateString()
): {
  completedTopics: CompletedTodayTopicSummary[];
  completedCards: VocabCard[];
} {
  const { topics, cards, logs } = getScopedData(state, courseId);
  const topicMap = new Map(topics.map((t) => [t.id, t]));
  const cardMap = new Map(cards.map((c) => [c.id, c]));

  const reviewedCardIds = new Set<string>();
  const logCountByTopic = new Map<string, number>();

  for (const card of cards) {
    if (card.lastReviewedAt && getBangkokDateString(card.lastReviewedAt) === todayStr) {
      reviewedCardIds.add(card.id);
    }
  }

  for (const log of logs) {
    if (log.date !== todayStr) continue;
    if (log.cardId && cardMap.has(log.cardId)) {
      reviewedCardIds.add(log.cardId);
    }
    const resolvedTopicId =
      log.topicId ?? (log.cardId ? cardMap.get(log.cardId)?.topicId : undefined);
    if (resolvedTopicId && topicMap.has(resolvedTopicId)) {
      logCountByTopic.set(resolvedTopicId, (logCountByTopic.get(resolvedTopicId) ?? 0) + 1);
    }
  }

  const cardsByTopic = new Map<string, VocabCard[]>();
  for (const cardId of reviewedCardIds) {
    const card = cardMap.get(cardId);
    if (!card || !topicMap.has(card.topicId)) continue;
    const arr = cardsByTopic.get(card.topicId) ?? [];
    arr.push(card);
    cardsByTopic.set(card.topicId, arr);
  }

  const practicedTopicIds = new Set<string>([
    ...cardsByTopic.keys(),
    ...logCountByTopic.keys(),
  ]);

  const completedTopics: CompletedTodayTopicSummary[] = [];
  const seenCardIds = new Set<string>();
  const completedCards: VocabCard[] = [];

  for (const topicId of practicedTopicIds) {
    const topic = topicMap.get(topicId);
    if (!topic) continue;
    let topicCards = cardsByTopic.get(topicId) ?? [];
    if (topicCards.length === 0) {
      // If user practiced a topic via Reading/Grammar/Speaking without individual card logs,
      // include that topic's cards (up to its daily limit) so they can still review it.
      const limit = topic.srsSchedule?.enabled
        ? topic.srsSchedule.dailyNewLimit
        : state.settings.dailyNewLimit || 10;
      topicCards = cards.filter((c) => c.topicId === topicId).slice(0, Math.max(limit, 5));
    }
    if (topicCards.length === 0) continue;

    completedTopics.push({
      topic,
      cards: topicCards,
      reviewCount: logCountByTopic.get(topicId) ?? topicCards.length,
    });

    for (const c of topicCards) {
      if (!seenCardIds.has(c.id)) {
        seenCardIds.add(c.id);
        completedCards.push(c);
      }
    }
  }

  completedTopics.sort(
    (a, b) => b.reviewCount - a.reviewCount || a.topic.title.localeCompare(b.topic.title)
  );

  return { completedTopics, completedCards };
}

export function computeFourMetrics(
  state: AppDataState,
  courseId: string,
  todayStr = getBangkokDateString()
): {
  retention30d: number | null;
  weeklyHoursLabel: string;
  weeklyMinutes: number;
  streakDays: number;
  overdueCount: number;
} {
  const { cards, logs } = getScopedData(state, courseId);

  // 1. 30-day retention %
  const cutoff30 = addDaysToBangkokDate(todayStr, -29);
  const logs30 = logs.filter((l) => l.date >= cutoff30);
  const gradedLogs30 = logs30.filter(
    (l) => typeof l.isCorrect === 'boolean' || typeof l.score === 'number'
  );

  let retention30d: number | null = null;
  if (gradedLogs30.length > 0) {
    const passed = gradedLogs30.filter((l) =>
      typeof l.isCorrect === 'boolean' ? l.isCorrect : (l.score ?? 0) >= 70
    ).length;
    retention30d = Math.round((passed / gradedLogs30.length) * 100);
  } else {
    const totalReviews = cards.reduce((s, c) => s + c.totalReviews, 0);
    const totalCorrect = cards.reduce((s, c) => s + c.correctCount, 0);
    retention30d = totalReviews > 0 ? Math.round((totalCorrect / totalReviews) * 100) : null;
  }

  // 2. Study hours this week (Mon..today in Asia/Bangkok)
  const weekStart = getStartOfBangkokWeekDateString(todayStr);
  const weekSeconds = logs
    .filter((l) => l.date >= weekStart && l.date <= todayStr)
    .reduce((sum, l) => sum + (l.durationSec ?? l.itemsCount * 20), 0);
  const weeklyMinutes = Math.round(weekSeconds / 60);
  const weeklyHoursLabel =
    weeklyMinutes >= 60 ? `${(weekSeconds / 3600).toFixed(1)} giờ` : `${weeklyMinutes} phút`;

  // 3. Consecutive streak in Asia/Bangkok
  const activeDates = new Set(logs.map((l) => l.date));
  let streakDays = 0;
  let cursor = todayStr;
  if (!activeDates.has(cursor)) {
    cursor = addDaysToBangkokDate(todayStr, -1);
  }
  while (activeDates.has(cursor)) {
    streakDays += 1;
    cursor = addDaysToBangkokDate(cursor, -1);
  }

  // 4. Overdue backlog (synced with buildTodaySessionQueue so Hero, 4-metrics, and Table always match)
  const overdueCount = buildTodaySessionQueue(state, courseId, todayStr).overdueCards.length;

  return {
    retention30d,
    weeklyHoursLabel,
    weeklyMinutes,
    streakDays,
    overdueCount,
  };
}

export function buildTopicSummaries(
  state: AppDataState,
  courseId: string,
  todayStr = getBangkokDateString()
): TopicRowSummary[] {
  const { topics, cards } = getScopedData(state, courseId);
  const courseMap = new Map(state.courses.map((c) => [c.id, c]));
  const todayQueue = buildTodaySessionQueue(state, courseId, todayStr);

  const overdueByTopic = new Map<string, VocabCard[]>();
  for (const c of todayQueue.overdueCards) {
    const arr = overdueByTopic.get(c.topicId) ?? [];
    arr.push(c);
    overdueByTopic.set(c.topicId, arr);
  }

  const todayCountByTopic = new Map<string, number>();
  for (const c of todayQueue.allSessionCards) {
    todayCountByTopic.set(c.topicId, (todayCountByTopic.get(c.topicId) ?? 0) + 1);
  }

  const rows: TopicRowSummary[] = topics.map((topic) => {
    const topicCards = cards.filter((c) => c.topicId === topic.id);
    const newCount = topicCards.filter((c) => getCardStage(c) === 'new').length;
    const masteredCount = topicCards.filter(isCardMastered).length;
    const learningCount = Math.max(0, topicCards.length - newCount - masteredCount);

    const topicOverdueCards = overdueByTopic.get(topic.id) ?? [];
    const overdueCount = topicOverdueCards.length;
    const dueTodayCount = todayCountByTopic.get(topic.id) ?? 0;

    let nextDueDays: number | null = null;
    if (overdueCount > 0) {
      const earliest = topicOverdueCards.map(getCardDueDateBangkok).sort()[0];
      const diffMs =
        new Date(`${earliest}T00:00:00Z`).getTime() - new Date(`${todayStr}T00:00:00Z`).getTime();
      nextDueDays = Math.round(diffMs / 86400000);
    } else if (dueTodayCount > 0) {
      nextDueDays = 0;
    } else if (topicCards.length > 0) {
      const tomorrowStr = addDaysToBangkokDate(todayStr, 1);
      const futureDates = topicCards
        .map(getCardDueDateBangkok)
        .filter((d) => d > todayStr)
        .sort();

      const hasDeferredPending = topicCards.some((c) => getCardDueDateBangkok(c) <= todayStr);
      let candidateDate = futureDates[0] ?? null;

      if (hasDeferredPending) {
        const sched = topic.srsSchedule;
        const studyDays = sched?.enabled && sched.studyDays.length > 0
          ? sched.studyDays
          : DEFAULT_STUDY_DAYS;
        let nextStudy = snapDateToStudyDays(tomorrowStr, studyDays);
        const skippedSet = new Set(sched?.skippedDates ?? []);
        for (let guard = 0; guard < 14 && skippedSet.has(nextStudy); guard += 1) {
          nextStudy = snapDateToStudyDays(addDaysToBangkokDate(nextStudy, 1), studyDays);
        }
        if (!candidateDate || nextStudy < candidateDate) {
          candidateDate = nextStudy;
        }
      }

      if (candidateDate) {
        const diffMs =
          new Date(`${candidateDate}T00:00:00Z`).getTime() -
          new Date(`${todayStr}T00:00:00Z`).getTime();
        nextDueDays = Math.round(diffMs / 86400000);
      }
    }

    const totalReviews = topicCards.reduce((s, c) => s + c.totalReviews, 0);
    const totalCorrect = topicCards.reduce((s, c) => s + c.correctCount, 0);
    const retentionPct = totalReviews > 0 ? Math.round((totalCorrect / totalReviews) * 100) : null;

    let status: TopicUrgencyStatus = 'Ổn';
    let urgencyRank = 3;
    if (overdueCount > 0) {
      status = 'Quá hạn';
      urgencyRank = 0;
    } else if (dueTodayCount > 0) {
      status = 'Hôm nay';
      urgencyRank = 1;
    } else if (nextDueDays !== null && nextDueDays <= 3) {
      status = 'Sắp tới';
      urgencyRank = 2;
    }

    return {
      topic,
      course: courseMap.get(topic.courseId),
      totalCards: topicCards.length,
      newCount,
      learningCount,
      masteredCount,
      overdueCount,
      dueTodayCount,
      nextDueDays,
      retentionPct,
      status,
      urgencyRank,
    };
  });

  return rows.sort((a, b) => {
    if (a.urgencyRank !== b.urgencyRank) return a.urgencyRank - b.urgencyRank;
    if (b.dueTodayCount !== a.dueTodayCount) return b.dueTodayCount - a.dueTodayCount;
    return a.topic.title.localeCompare(b.topic.title);
  });
}

export function buildDeliberateInsights(
  state: AppDataState,
  courseId: string
): {
  weakestSkills: SkillPerformance[];
  repeatedMistakes: RepeatedMistakeItem[];
  recommendedAction: {
    mode: PracticeSubTab | 'thinking' | 'translation';
    title: string;
    detail: string;
    topicId?: string;
  };
} {
  const { logs, topics } = getScopedData(state, courseId);
  const modes: (PracticeSubTab | 'thinking' | 'translation')[] = [
    'learn',
    'speaking',
    'conversation',
    'grammar',
    'reading',
    'game',
    'dictation',
    'translation',
    'thinking',
  ];

  const skillStats: SkillPerformance[] = modes.map((mode) => {
    const modeLogs = logs.filter((l) => l.mode === mode);
    if (modeLogs.length === 0) {
      return {
        mode,
        label: SKILL_LABELS[mode],
        accuracy: null,
        attempts: 0,
        trend: 'none',
      };
    }

    const avg = (arr: PracticeLog[]) => {
      const vals = arr.map((l) =>
        typeof l.score === 'number' ? l.score : l.isCorrect === false ? 0 : 100
      );
      return Math.round(vals.reduce((s, v) => s + v, 0) / vals.length);
    };

    const accuracy = avg(modeLogs);
    let trend: SkillPerformance['trend'] = 'flat';
    if (modeLogs.length >= 4) {
      const mid = Math.floor(modeLogs.length / 2);
      const recentAvg = avg(modeLogs.slice(0, mid));
      const olderAvg = avg(modeLogs.slice(mid));
      if (recentAvg - olderAvg >= 5) trend = 'up';
      else if (olderAvg - recentAvg >= 5) trend = 'down';
    }

    return {
      mode,
      label: SKILL_LABELS[mode],
      accuracy,
      attempts: modeLogs.length,
      trend,
    };
  });

  // Sort weakest first: practiced with lowest accuracy first, then unpracticed
  const weakestSkills = [...skillStats]
    .sort((a, b) => {
      if (a.accuracy !== null && b.accuracy !== null) {
        if (a.accuracy !== b.accuracy) return a.accuracy - b.accuracy;
        return a.attempts - b.attempts;
      }
      if (a.accuracy !== null) return -1;
      if (b.accuracy !== null) return 1;
      return 0;
    })
    .slice(0, 3);

  // Aggregate recent mistakes
  const mistakeMap = new Map<string, RepeatedMistakeItem>();
  for (const log of logs) {
    if (!log.mistake) continue;
    const key = `${log.mode}:${log.mistake.target.toLowerCase()}`;
    const existing = mistakeMap.get(key);
    if (existing) {
      existing.count += 1;
    } else {
      mistakeMap.set(key, {
        key,
        target: log.mistake.target,
        attempt: log.mistake.attempt,
        reason: log.mistake.reason ?? getSkillLabel(log.mode),
        mode: log.mode,
        topicId: log.mistake.topicId ?? log.topicId,
        count: 1,
        lastSeenAt: log.createdAt,
      });
    }
  }

  const repeatedMistakes = Array.from(mistakeMap.values())
    .sort((a, b) => b.count - a.count || b.lastSeenAt.localeCompare(a.lastSeenAt))
    .slice(0, 4);

  const primaryWeak = weakestSkills[0];
  const fallbackTopicId = repeatedMistakes[0]?.topicId ?? topics[0]?.id;

  const recommendedAction =
    primaryWeak && primaryWeak.accuracy !== null
      ? {
          mode: primaryWeak.mode,
          title: `15 phút luyện ${primaryWeak.label}`,
          detail: `Độ chính xác hiện tại ${primaryWeak.accuracy}%, mục tiêu đạt ≥ 80%`,
          topicId: fallbackTopicId,
        }
      : {
          mode: 'dictation' as const,
          title: '15 phút Nghe Chép & Học chủ động',
          detail: 'Chưa có lịch sử bài luyện — hãy bắt đầu để hệ thống đo điểm yếu, mục tiêu ≥ 80%',
          topicId: fallbackTopicId,
        };

  return {
    weakestSkills,
    repeatedMistakes,
    recommendedAction,
  };
}

export const TOPIC_GROUP_META: Record<
  TopicGroupKey,
  {
    key: TopicGroupKey;
    label: string;
    shortLabel: string;
    description: string;
    defaultCategory: TopicCategory;
  }
> = {
  review: {
    key: 'review',
    label: 'Nhóm riêng (Ôn thẻ)',
    shortLabel: 'Nhóm riêng',
    description: 'Các chủ đề từ vựng riêng phục vụ Ôn thẻ SRS và luyện kỹ năng.',
    defaultCategory: 'custom',
  },
  deliberate: {
    key: 'deliberate',
    label: 'Từ báo / Paper / ... (Luyện chủ đích)',
    shortLabel: 'Từ báo / Paper',
    description: 'Các chủ đề trích xuất từ bài báo, paper, podcast/video trong Luyện tư duy.',
    defaultCategory: 'thinking-studio',
  },
  translation: {
    key: 'translation',
    label: 'Từ hội thoại (Luyện dịch)',
    shortLabel: 'Từ hội thoại',
    description: 'Các chủ đề từ vựng, mẫu câu từ hội thoại và phần Luyện dịch.',
    defaultCategory: 'translation',
  },
  listening: {
    key: 'listening',
    label: 'Từ luyện nghe (Listening)',
    shortLabel: 'Từ luyện nghe',
    description: 'Các chủ đề từ vựng được note và lưu trực tiếp từ video/podcast trong Luyện nghe.',
    defaultCategory: 'listening',
  },
};

export function getTopicGroupKey(category?: TopicCategory): TopicGroupKey {
  if (category === 'thinking-studio') return 'deliberate';
  if (category === 'translation') return 'translation';
  if (category === 'listening') return 'listening';
  return 'review';
}

export interface TopicStudySessionEntry {
  id: string;
  date: string;
  startedAt: string;
  endedAt: string;
  mode: PracticeMode;
  modeLabel: string;
  kind: 'learn' | 'review' | 'mixed';
  itemsCount: number;
  durationSec: number;
  accuracyPct: number | null;
}

export interface TopicStudyModeBreakdown {
  mode: PracticeMode;
  label: string;
  sessionsCount: number;
  itemsCount: number;
}

export interface TopicStudyStats {
  topicId: string;
  totalCards: number;
  learnedCardsCount: number;
  learnCount: number;
  reviewCount: number;
  totalSessions: number;
  totalCardReviews: number;
  retentionPct: number | null;
  studyDaysCount: number;
  lastStudiedAt: string | null;
  modeBreakdown: TopicStudyModeBreakdown[];
  recentSessions: TopicStudySessionEntry[];
}

const SESSION_GAP_MS = 20 * 60 * 1000;

/**
 * Computes study ("số lần học") and review ("số lần ôn") statistics per topic
 * by grouping PracticeLog entries into sessions and combining card review counters.
 */
export function buildTopicStudyStatsMap(state: AppDataState): Map<string, TopicStudyStats> {
  const cardsByTopic = new Map<string, VocabCard[]>();
  const cardTopicMap = new Map<string, string>();
  for (const c of state.cards) {
    cardTopicMap.set(c.id, c.topicId);
    const list = cardsByTopic.get(c.topicId) ?? [];
    list.push(c);
    cardsByTopic.set(c.topicId, list);
  }

  const logsByTopic = new Map<string, PracticeLog[]>();
  for (const log of state.practiceLogs) {
    const resolvedTopicId = log.topicId ?? (log.cardId ? cardTopicMap.get(log.cardId) : undefined);
    if (!resolvedTopicId) continue;
    const arr = logsByTopic.get(resolvedTopicId) ?? [];
    arr.push(log);
    logsByTopic.set(resolvedTopicId, arr);
  }

  const result = new Map<string, TopicStudyStats>();

  for (const topic of state.topics) {
    const topicCards = cardsByTopic.get(topic.id) ?? [];
    const topicLogs = [...(logsByTopic.get(topic.id) ?? [])].sort(
      (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
    );

    const sessions: TopicStudySessionEntry[] = [];
    let currentGroup: PracticeLog[] = [];

    const flushGroup = (group: PracticeLog[]) => {
      if (group.length === 0) return;
      const first = group[0];
      const last = group[group.length - 1];
      const mode = first.mode;

      let kind: TopicStudySessionEntry['kind'] = 'learn';
      if (mode === 'flashcard') {
        const hasNew = group.some((l) => l.wasNew === true);
        const hasReview = group.some((l) => l.wasNew === false || l.wasNew === undefined);
        if (hasNew && hasReview) kind = 'mixed';
        else if (hasNew) kind = 'learn';
        else kind = 'review';
      }

      const itemsCount = group.reduce((s, l) => s + (l.itemsCount || 1), 0);
      const durationSec = group.reduce((s, l) => s + (l.durationSec ?? 0), 0);
      const checked = group.filter((l) => typeof l.isCorrect === 'boolean' || typeof l.score === 'number');
      const accuracyPct =
        checked.length > 0
          ? Math.round(
              checked.reduce(
                (s, l) => s + (typeof l.score === 'number' ? l.score : l.isCorrect ? 100 : 0),
                0
              ) / checked.length
            )
          : null;

      sessions.push({
        id: `${topic.id}-sess-${sessions.length + 1}`,
        date: first.date || getBangkokDateString(first.createdAt),
        startedAt: first.createdAt,
        endedAt: last.createdAt,
        mode,
        modeLabel: getSkillLabel(mode),
        kind,
        itemsCount,
        durationSec,
        accuracyPct,
      });
    };

    for (const log of topicLogs) {
      if (currentGroup.length === 0) {
        currentGroup.push(log);
        continue;
      }
      const prev = currentGroup[currentGroup.length - 1];
      const gapMs = new Date(log.createdAt).getTime() - new Date(prev.createdAt).getTime();
      if (log.mode === prev.mode && log.date === prev.date && gapMs <= SESSION_GAP_MS) {
        currentGroup.push(log);
      } else {
        flushGroup(currentGroup);
        currentGroup = [log];
      }
    }
    flushGroup(currentGroup);

    const learnedCardsCount = topicCards.filter((c) => c.totalReviews > 0).length;
    const totalCardReviews = topicCards.reduce((s, c) => s + c.totalReviews, 0);
    const totalCorrect = topicCards.reduce((s, c) => s + c.correctCount, 0);
    const retentionPct =
      totalCardReviews > 0 ? Math.round((totalCorrect / totalCardReviews) * 100) : null;

    let learnCount = sessions.filter((s) => s.kind === 'learn' || s.kind === 'mixed').length;
    let reviewCount = sessions.filter((s) => s.kind === 'review' || s.kind === 'mixed').length;

    const studyDates = new Set<string>(sessions.map((s) => s.date));
    let lastStudiedAt: string | null =
      sessions.length > 0 ? sessions[sessions.length - 1].endedAt : null;

    for (const c of topicCards) {
      if (c.lastReviewedAt) {
        studyDates.add(getBangkokDateString(c.lastReviewedAt));
        if (!lastStudiedAt || c.lastReviewedAt > lastStudiedAt) {
          lastStudiedAt = c.lastReviewedAt;
        }
      }
    }

    // Fallback when cards were reviewed before logs existed or imported from backup
    if (learnCount === 0 && learnedCardsCount > 0 && sessions.length === 0) {
      learnCount = 1;
    }
    if (reviewCount === 0 && totalCardReviews > learnedCardsCount && sessions.length === 0) {
      reviewCount = Math.max(1, studyDates.size);
    }

    const breakdownMap = new Map<PracticeMode, TopicStudyModeBreakdown>();
    for (const s of sessions) {
      const cur = breakdownMap.get(s.mode) ?? {
        mode: s.mode,
        label: s.modeLabel,
        sessionsCount: 0,
        itemsCount: 0,
      };
      cur.sessionsCount += 1;
      cur.itemsCount += s.itemsCount;
      breakdownMap.set(s.mode, cur);
    }

    result.set(topic.id, {
      topicId: topic.id,
      totalCards: topicCards.length,
      learnedCardsCount,
      learnCount,
      reviewCount,
      totalSessions: Math.max(sessions.length, learnCount + reviewCount > 0 ? 1 : 0),
      totalCardReviews,
      retentionPct,
      studyDaysCount: studyDates.size,
      lastStudiedAt,
      modeBreakdown: Array.from(breakdownMap.values()).sort(
        (a, b) => b.sessionsCount - a.sessionsCount
      ),
      recentSessions: [...sessions].reverse().slice(0, 25),
    });
  }

  return result;
}

export interface ThreePillarSummary {
  vocab: {
    totalTopics: number;
    totalCards: number;
    masteredCards: number;
    learningCards: number;
    newCards: number;
    dueTodayCount: number;
    accuracyPct: number | null;
    totalAttempts: number;
    groupCounts: Record<TopicGroupKey, number>;
  };
  thinking: {
    totalSessions: number;
    inProgressCount: number;
    completedCount: number;
    archivedCount: number;
    notedVocabCount: number;
    translationDoneCount: number;
    translationTotalCount: number;
    practiceLogsCount: number;
    avgScorePct: number | null;
  };
  listening: {
    totalVideos: number;
    myVideosCount: number;
    inProgressCount: number;
    completedCount: number;
    archivedCount: number;
    dictatedLines: number;
    shadowedLines: number;
    totalTrackedLines: number;
    avgQuizScorePct: number | null;
    listeningMinutes: number;
  };
}

/**
 * Computes dedicated tracking summaries for the 3 core learning pillars
 * displayed on the Overview Dashboard: Vocabulary, Deliberate Thinking, and Listening.
 */
export function computeThreePillarSummary(
  state: AppDataState,
  selectedCourseId: string
): ThreePillarSummary {
  const scopedTopics =
    selectedCourseId === 'all'
      ? state.topics
      : state.topics.filter((t) => t.courseId === selectedCourseId);
  const topicIds = new Set(scopedTopics.map((t) => t.id));
  const scopedCards = state.cards.filter((c) => topicIds.has(c.topicId));

  const groupCounts: Record<TopicGroupKey, number> = {
    review: 0,
    deliberate: 0,
    translation: 0,
    listening: 0,
  };
  for (const t of scopedTopics) {
    groupCounts[getTopicGroupKey(t.category)] += 1;
  }

  let masteredCards = 0;
  let learningCards = 0;
  let newCards = 0;
  let dueTodayCount = 0;

  for (const c of scopedCards) {
    const stage = getCardStage(c);
    if (isCardMastered(c) || stage === 'mastered') masteredCards += 1;
    else if (stage === 'learning') learningCards += 1;
    else newCards += 1;

    if (isCardOverdue(c) || isCardDueTodayBangkok(c)) {
      dueTodayCount += 1;
    }
  }

  const vocabModes = new Set<PracticeMode>([
    'flashcard',
    'learn',
    'game',
    'reading',
    'dictation',
    'grammar',
    'speaking',
    'conversation',
  ]);
  const vocabLogs = state.practiceLogs.filter(
    (l) =>
      vocabModes.has(l.mode) &&
      (selectedCourseId === 'all' || !l.courseId || l.courseId === selectedCourseId)
  );
  const scoredVocabLogs = vocabLogs.filter(
    (l) => l.isCorrect !== undefined || l.score !== undefined
  );
  const vocabAccuracyPct =
    scoredVocabLogs.length > 0
      ? Math.round(
          scoredVocabLogs.reduce((sum, l) => {
            if (l.score !== undefined) return sum + l.score;
            return sum + (l.isCorrect ? 100 : 0);
          }, 0) / scoredVocabLogs.length
        )
      : null;

  // 2. Thinking & Translation pillar
  let inProgressThinking = 0;
  let completedThinking = 0;
  let archivedThinking = 0;
  let notedVocabCount = 0;
  for (const s of state.thinkingSessions) {
    const st = s.status ?? 'in-progress';
    if (st === 'completed') completedThinking += 1;
    else if (st === 'archived') archivedThinking += 1;
    else inProgressThinking += 1;
    notedVocabCount += s.annotations?.length ?? 0;
  }

  const thinkingLogs = state.practiceLogs.filter(
    (l) => l.mode === 'thinking' || l.mode === 'translation'
  );
  const scoredThinkingLogs = thinkingLogs.filter(
    (l) => l.score !== undefined || l.isCorrect !== undefined
  );
  const avgThinkingScorePct =
    scoredThinkingLogs.length > 0
      ? Math.round(
          scoredThinkingLogs.reduce((sum, l) => {
            if (l.score !== undefined) return sum + l.score;
            return sum + (l.isCorrect ? 100 : 0);
          }, 0) / scoredThinkingLogs.length
        )
      : null;

  // 3. Listening pillar
  let myVideosCount = 0;
  let inProgressListening = 0;
  let completedListening = 0;
  let archivedListening = 0;
  let dictatedLines = 0;
  let shadowedLines = 0;
  let totalTrackedLines = 0;
  const quizScores: number[] = [];

  for (const v of state.listeningVideos) {
    const prog = state.listeningProgress[v.id];
    const hasActivity = Boolean(v.isCustom || prog);
    if (hasActivity) {
      myVideosCount += 1;
      totalTrackedLines += v.lines.length;
    }

    const explicitStatus = prog?.status;
    const isLineComplete =
      v.lines.length > 0 &&
      Boolean(
        prog &&
          (prog.dictatedLineIds.length >= v.lines.length ||
            prog.shadowedLineIds.length >= v.lines.length)
      );
    const resolvedStatus =
      explicitStatus ?? (isLineComplete ? 'completed' : prog ? 'in-progress' : undefined);

    if (resolvedStatus === 'completed') completedListening += 1;
    else if (resolvedStatus === 'archived') archivedListening += 1;
    else if (resolvedStatus === 'in-progress' || v.isCustom) inProgressListening += 1;

    if (prog) {
      dictatedLines += prog.dictatedLineIds.length;
      shadowedLines += prog.shadowedLineIds.length;
      if (prog.quizScorePct !== undefined) {
        quizScores.push(prog.quizScorePct);
      }
    }
  }

  const listeningLogs = state.practiceLogs.filter((l) => l.mode === 'listening');
  const listeningSec = listeningLogs.reduce((sum, l) => sum + (l.durationSec ?? 25), 0);

  return {
    vocab: {
      totalTopics: scopedTopics.length,
      totalCards: scopedCards.length,
      masteredCards,
      learningCards,
      newCards,
      dueTodayCount,
      accuracyPct: vocabAccuracyPct,
      totalAttempts: vocabLogs.reduce((sum, l) => sum + (l.itemsCount || 1), 0),
      groupCounts,
    },
    thinking: {
      totalSessions: state.thinkingSessions.length,
      inProgressCount: inProgressThinking,
      completedCount: completedThinking,
      archivedCount: archivedThinking,
      notedVocabCount,
      translationDoneCount: state.completedTranslationIds.length,
      translationTotalCount: state.translationParagraphs.length,
      practiceLogsCount: thinkingLogs.length,
      avgScorePct: avgThinkingScorePct,
    },
    listening: {
      totalVideos: state.listeningVideos.length,
      myVideosCount,
      inProgressCount: inProgressListening,
      completedCount: completedListening,
      archivedCount: archivedListening,
      dictatedLines,
      shadowedLines,
      totalTrackedLines,
      avgQuizScorePct:
        quizScores.length > 0
          ? Math.round(quizScores.reduce((a, b) => a + b, 0) / quizScores.length)
          : null,
      listeningMinutes: Math.round(listeningSec / 60),
    },
  };
}
