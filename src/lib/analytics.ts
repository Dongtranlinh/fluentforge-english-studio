import {
  AppDataState,
  Course,
  PracticeLog,
  PracticeSubTab,
  Topic,
  VocabCard,
} from '../types';
import {
  getCardDueDateBangkok,
  getCardStage,
  isCardDueTodayBangkok,
  isCardMastered,
  isCardOverdue,
} from './srs';
import {
  addDaysToBangkokDate,
  getBangkokDateString,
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
  mode: PracticeSubTab | 'thinking' | 'translation' | 'flashcard';
  topicId?: string;
  count: number;
  lastSeenAt: string;
}

const SKILL_LABELS: Record<PracticeSubTab | 'thinking' | 'translation', string> = {
  learn: 'Kết hợp / Ghi nhớ',
  speaking: 'Speaking',
  conversation: 'Hội thoại',
  grammar: 'Ngữ pháp',
  reading: 'Đọc hiểu',
  game: 'Test / Game',
  dictation: 'Nghe Chép',
  translation: 'Luyện dịch',
  thinking: 'Luyện tư duy',
};

export function getSkillLabel(
  mode: PracticeSubTab | 'thinking' | 'translation' | 'flashcard'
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
  const logs =
    courseId === 'all'
      ? state.practiceLogs
      : state.practiceLogs.filter(
          (l) => l.courseId === courseId || (l.topicId && topicIds.has(l.topicId))
        );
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
  const { cards } = getScopedData(state, courseId);

  const overdueCards = cards
    .filter((c) => isCardOverdue(c, todayStr))
    .sort((a, b) => new Date(a.nextReviewAt).getTime() - new Date(b.nextReviewAt).getTime());

  const dueReviewCards = cards
    .filter((c) => c.totalReviews > 0 && isCardDueTodayBangkok(c, todayStr) && !isCardOverdue(c, todayStr))
    .sort((a, b) => new Date(a.nextReviewAt).getTime() - new Date(b.nextReviewAt).getTime());

  const newCardsStudiedToday = cards.filter(
    (c) =>
      c.totalReviews > 0 &&
      c.lastReviewedAt &&
      getBangkokDateString(c.lastReviewedAt) === todayStr &&
      c.totalReviews === 1
  ).length;

  const remainingNewAllowance = Math.max(0, (state.settings.dailyNewLimit || 10) - newCardsStudiedToday);
  const newPool = cards.filter(
    (c) => getCardStage(c) === 'new' && isCardDueTodayBangkok(c, todayStr)
  );
  const newToLearnCards = newPool.slice(0, remainingNewAllowance);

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

  // 4. Overdue backlog
  const overdueCount = cards.filter((c) => isCardOverdue(c, todayStr)).length;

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

  const rows: TopicRowSummary[] = topics.map((topic) => {
    const topicCards = cards.filter((c) => c.topicId === topic.id);
    const newCount = topicCards.filter((c) => getCardStage(c) === 'new').length;
    const masteredCount = topicCards.filter(isCardMastered).length;
    const learningCount = Math.max(0, topicCards.length - newCount - masteredCount);

    const overdueCount = topicCards.filter((c) => isCardOverdue(c, todayStr)).length;
    const dueTodayCount = topicCards.filter((c) => isCardDueTodayBangkok(c, todayStr)).length;

    let nextDueDays: number | null = null;
    if (topicCards.length > 0) {
      const sortedDates = topicCards.map(getCardDueDateBangkok).sort();
      const earliest = sortedDates[0];
      const diffMs =
        new Date(`${earliest}T00:00:00Z`).getTime() - new Date(`${todayStr}T00:00:00Z`).getTime();
      nextDueDays = Math.round(diffMs / 86400000);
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
