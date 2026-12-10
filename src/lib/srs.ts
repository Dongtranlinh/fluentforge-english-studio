import { SrsQuality, TopicSrsSchedule, TopicStudyPriority, VocabCard } from '../types';
import {
  addDaysToBangkokDate,
  getBangkokDateString,
  getBangkokWeekdayIndex,
  getEndOfBangkokDayMs,
  getStartOfBangkokDayMs,
} from './time';

export const DEFAULT_STUDY_DAYS = [0, 1, 2, 3, 4, 5, 6]; // T2..CN

export const TOPIC_PRIORITY_PRESETS: Record<
  TopicStudyPriority,
  {
    label: string;
    shortLabel: string;
    description: string;
    multiplier: number;
    defaultDailyNew: number;
    defaultMaxInterval?: number;
  }
> = {
  relaxed: {
    label: 'Duy trì nhẹ (Giãn thưa)',
    shortLabel: 'Duy trì nhẹ',
    description: 'Giãn khoảng cách ôn dài hơn (1.25x), phù hợp chủ đề đã nhớ tốt.',
    multiplier: 1.25,
    defaultDailyNew: 5,
    defaultMaxInterval: 90,
  },
  standard: {
    label: 'Chuẩn SM-2 (Cân bằng)',
    shortLabel: 'Chuẩn SM-2',
    description: 'Nhịp lặp lại ngắt quãng SM-2 tiêu chuẩn (1.0x).',
    multiplier: 1.0,
    defaultDailyNew: 10,
    defaultMaxInterval: 60,
  },
  intensive: {
    label: 'Ôn dày (Tăng cường)',
    shortLabel: 'Ôn dày',
    description: 'Rút ngắn khoảng cách lặp lại (0.8x) để củng cố từ dễ quên.',
    multiplier: 0.8,
    defaultDailyNew: 12,
    defaultMaxInterval: 30,
  },
  exam: {
    label: 'Nước rút (Mục tiêu ngày)',
    shortLabel: 'Nước rút',
    description: 'Ôn sát sao (0.7x) và giới hạn chu kỳ tối đa để kịp trước hạn thi.',
    multiplier: 0.7,
    defaultDailyNew: 15,
    defaultMaxInterval: 14,
  },
};

export function getDefaultTopicSrsSchedule(globalDailyNewLimit = 10): TopicSrsSchedule {
  return {
    enabled: false,
    priority: 'standard',
    dailyNewLimit: globalDailyNewLimit,
    dailyReviewLimit: 30,
    intervalMultiplier: 1.0,
    maxIntervalDays: 60,
    studyDays: [...DEFAULT_STUDY_DAYS],
  };
}

/**
 * Given a target YYYY-MM-DD in Asia/Bangkok and allowed studyDays (0=Mon..6=Sun),
 * snaps forward to the nearest allowed study day (within 7 days).
 */
export function snapDateToStudyDays(targetDateStr: string, studyDays: number[]): string {
  if (!studyDays || studyDays.length === 0 || studyDays.length >= 7) {
    return targetDateStr;
  }
  const allowed = new Set(studyDays);
  for (let offset = 0; offset < 7; offset += 1) {
    const candidate = addDaysToBangkokDate(targetDateStr, offset);
    if (allowed.has(getBangkokWeekdayIndex(candidate))) {
      return candidate;
    }
  }
  return targetDateStr;
}

function diffBangkokDays(fromDateStr: string, toDateStr: string): number {
  const fromMs = new Date(`${fromDateStr}T00:00:00Z`).getTime();
  const toMs = new Date(`${toDateStr}T00:00:00Z`).getTime();
  return Math.round((toMs - fromMs) / 86400000);
}

/**
 * SM-2 Spaced Repetition calculation with optional per-topic schedule adjustments.
 * quality: 1 (Again), 3 (Hard), 4 (Good), 5 (Easy)
 */
export function calculateNextReview(
  card: VocabCard,
  quality: SrsQuality,
  topicSchedule?: TopicSrsSchedule
): VocabCard {
  const now = new Date();
  const todayStr = getBangkokDateString(now);
  let { easeFactor, interval, repetitions } = card;

  if (quality < 3) {
    // Reset repetitions on failure
    repetitions = 0;
    interval = 0;
  } else {
    if (repetitions === 0) {
      interval = 1;
    } else if (repetitions === 1) {
      interval = quality === 5 ? 4 : 3;
    } else {
      const multiplier = quality === 3 ? 0.85 : quality === 5 ? 1.3 : 1;
      interval = Math.max(1, Math.round(interval * easeFactor * multiplier));
    }

    if (topicSchedule?.enabled) {
      const topicMult = topicSchedule.intervalMultiplier > 0 ? topicSchedule.intervalMultiplier : 1;
      interval = Math.max(1, Math.round(interval * topicMult));
      if (topicSchedule.maxIntervalDays && topicSchedule.maxIntervalDays > 0) {
        interval = Math.min(interval, topicSchedule.maxIntervalDays);
      }
      if (topicSchedule.studyDays && topicSchedule.studyDays.length > 0 && topicSchedule.studyDays.length < 7) {
        const rawTargetDate = addDaysToBangkokDate(todayStr, interval);
        const snappedDate = snapDateToStudyDays(rawTargetDate, topicSchedule.studyDays);
        interval = Math.max(1, diffBangkokDays(todayStr, snappedDate));
      }
    }

    repetitions += 1;
  }

  // Standard SM-2 ease factor update
  const delta = 0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02);
  easeFactor = Math.max(1.3, Number((easeFactor + delta).toFixed(2)));

  const nextDate = new Date(now);
  let nextReviewIso: string;
  if (interval === 0) {
    // Review again in 10 minutes
    nextDate.setMinutes(nextDate.getMinutes() + 10);
    nextReviewIso = nextDate.toISOString();
  } else if (
    topicSchedule?.enabled &&
    topicSchedule.startTime &&
    /^\d{2}:\d{2}$/.test(topicSchedule.startTime)
  ) {
    const targetDayStr = addDaysToBangkokDate(todayStr, interval);
    nextReviewIso = `${targetDayStr}T${topicSchedule.startTime}:00.000+07:00`;
  } else {
    nextDate.setDate(nextDate.getDate() + interval);
    nextReviewIso = nextDate.toISOString();
  }

  return {
    ...card,
    easeFactor,
    interval,
    repetitions,
    nextReviewAt: nextReviewIso,
    lastReviewedAt: now.toISOString(),
    totalReviews: card.totalReviews + 1,
    correctCount: quality >= 3 ? card.correctCount + 1 : card.correctCount,
  };
}

export function isCardDue(card: VocabCard, now = new Date()): boolean {
  return new Date(card.nextReviewAt).getTime() <= now.getTime();
}

export function isCardMastered(card: VocabCard): boolean {
  return card.repetitions >= 3 && card.interval >= 6;
}

export function getCardStage(card: VocabCard): 'new' | 'learning' | 'mastered' {
  if (card.totalReviews === 0 && card.repetitions === 0) return 'new';
  if (isCardMastered(card)) return 'mastered';
  return 'learning';
}

export function isCardOverdue(card: VocabCard, todayStr = getBangkokDateString()): boolean {
  if (card.totalReviews === 0) return false;
  return new Date(card.nextReviewAt).getTime() < getStartOfBangkokDayMs(todayStr);
}

export function isCardDueTodayBangkok(card: VocabCard, todayStr = getBangkokDateString()): boolean {
  return new Date(card.nextReviewAt).getTime() <= getEndOfBangkokDayMs(todayStr);
}

export function getCardDueDateBangkok(card: VocabCard): string {
  return getBangkokDateString(card.nextReviewAt);
}

export function formatIntervalLabel(
  card: VocabCard,
  quality: SrsQuality,
  topicSchedule?: TopicSrsSchedule
): string {
  const simulated = calculateNextReview(card, quality, topicSchedule);
  if (simulated.interval === 0) return '10 phút';
  if (simulated.interval === 1) return '1 ngày';
  return `${simulated.interval} ngày`;
}

export function getDueCards(cards: VocabCard[], topicId?: string): VocabCard[] {
  const now = new Date();
  return cards
    .filter((c) => (!topicId || c.topicId === topicId) && isCardDue(c, now))
    .sort((a, b) => new Date(a.nextReviewAt).getTime() - new Date(b.nextReviewAt).getTime());
}

/**
 * Fallback display meaning: prefers Vietnamese `meaning`, falls back to `definitionEn`, then `word`.
 */
export function getCardPrimaryMeaning(card: VocabCard): string {
  return card.meaning?.trim() || card.definitionEn?.trim() || card.word;
}

/**
 * Simulates a clean SM-2 "Nhớ (Good)" progression for previewing a topic's SRS schedule.
 */
export function previewSrsMilestones(topicSchedule?: TopicSrsSchedule): number[] {
  const intervals: number[] = [];
  let interval = 0;
  let ease = 2.5;
  const mult = topicSchedule?.enabled && topicSchedule.intervalMultiplier > 0
    ? topicSchedule.intervalMultiplier
    : 1;
  const maxCap = topicSchedule?.enabled && topicSchedule.maxIntervalDays ? topicSchedule.maxIntervalDays : 365;

  for (let rep = 0; rep < 5; rep += 1) {
    if (rep === 0) interval = 1;
    else if (rep === 1) interval = 3;
    else interval = Math.max(1, Math.round(interval * ease));
    const adjusted = Math.min(maxCap, Math.max(1, Math.round(interval * mult)));
    intervals.push(adjusted);
    interval = adjusted;
  }
  return intervals;
}

export interface TopicSrsSuggestion {
  recommendedSchedule: TopicSrsSchedule;
  headline: string;
  reasons: string[];
  estimatedDaysToFinishNew: number;
  estimatedDailyMinutes: number;
  stats: {
    total: number;
    newCount: number;
    learningCount: number;
    masteredCount: number;
    overdueCount: number;
    dueTodayCount: number;
    retentionPct: number | null;
  };
}

/**
 * Builds an adaptive Spaced Repetition schedule suggestion for a specific topic
 * based on its real card stages, overdue backlog, retention %, and optional target date.
 */
export function buildTopicSrsSuggestion(
  topicCards: VocabCard[],
  globalDailyNewLimit = 10,
  targetMasteryDate?: string,
  todayStr = getBangkokDateString(),
  startDate?: string,
  startTime?: string
): TopicSrsSuggestion {
  const total = topicCards.length;
  const newCount = topicCards.filter((c) => getCardStage(c) === 'new').length;
  const masteredCount = topicCards.filter(isCardMastered).length;
  const learningCount = Math.max(0, total - newCount - masteredCount);
  const overdueCount = topicCards.filter((c) => isCardOverdue(c, todayStr)).length;
  const dueTodayCount = topicCards.filter((c) => isCardDueTodayBangkok(c, todayStr)).length;

  const totalReviews = topicCards.reduce((s, c) => s + c.totalReviews, 0);
  const totalCorrect = topicCards.reduce((s, c) => s + c.correctCount, 0);
  const retentionPct = totalReviews > 0 ? Math.round((totalCorrect / totalReviews) * 100) : null;

  const reasons: string[] = [];
  let priority: TopicStudyPriority = 'standard';
  let intervalMultiplier = 1.0;
  let dailyNewLimit = Math.min(Math.max(globalDailyNewLimit, 5), Math.max(total, 5));
  let dailyReviewLimit = 30;
  let maxIntervalDays = 60;
  let studyDays = [...DEFAULT_STUDY_DAYS];
  let headline = 'Nhịp độ chuẩn SM-2 (Cân bằng giữa ghi nhớ và thời gian ôn)';

  const effectiveAnchor = startDate && startDate > todayStr ? startDate : todayStr;

  if (startDate && startDate > todayStr) {
    reasons.push(
      `Lịch bắt đầu từ ${startDate.split('-').reverse().join('/')}${startTime ? ` lúc ${startTime}` : ''}: thẻ mới sẽ được mở dần từ ngày này để tránh dồn tải.`
    );
  }

  if (targetMasteryDate && targetMasteryDate > effectiveAnchor) {
    const daysLeft = Math.max(1, diffBangkokDays(effectiveAnchor, targetMasteryDate));
    const bufferDays = daysLeft >= 10 ? 3 : 1;
    const activeWindow = Math.max(1, daysLeft - bufferDays);
    priority = daysLeft <= 21 ? 'exam' : 'intensive';
    intervalMultiplier = daysLeft <= 14 ? 0.7 : 0.85;
    maxIntervalDays = Math.max(3, Math.min(30, Math.floor(daysLeft * 0.45)));
    dailyNewLimit = newCount > 0 ? Math.max(3, Math.ceil(newCount / activeWindow)) : 5;
    dailyReviewLimit = Math.max(20, Math.ceil((total + overdueCount) / Math.max(1, Math.min(daysLeft, 5))));
    studyDays = [...DEFAULT_STUDY_DAYS];
    headline = `Lộ trình nước rút còn ${daysLeft} ngày đến mục tiêu`;
    reasons.push(
      `Còn ${daysLeft} ngày đến ${targetMasteryDate.split('-').reverse().join('/')}: cần học ~${dailyNewLimit} thẻ mới/ngày (chừa ${bufferDays} ngày cuối ôn tổng hợp).`
    );
    reasons.push(
      `Giới hạn chu kỳ ôn tối đa ${maxIntervalDays} ngày và hệ số ${intervalMultiplier}x để mỗi từ được lặp lại ít nhất 2–3 vòng trước hạn.`
    );
  } else if (overdueCount >= 5 || (retentionPct !== null && retentionPct < 72)) {
    priority = 'intensive';
    intervalMultiplier = 0.8;
    dailyNewLimit = newCount > 0 ? Math.min(5, newCount) : 5;
    dailyReviewLimit = Math.max(15, Math.min(40, overdueCount + 10));
    maxIntervalDays = 30;
    studyDays = [...DEFAULT_STUDY_DAYS];
    headline = 'Ưu tiên dọn tồn đọng & củng cố từ hay quên';
    if (overdueCount >= 5) {
      reasons.push(
        `Đang có ${overdueCount} thẻ quá hạn: giảm thẻ mới xuống ${dailyNewLimit} thẻ/ngày để không bị quá tải.`
      );
    }
    if (retentionPct !== null && retentionPct < 72) {
      reasons.push(
        `Độ nhớ chủ đề đang ở mức ${retentionPct}% (<75%): rút ngắn giãn cách SM-2 xuống 0.8x để nhắc sớm hơn.`
      );
    }
  } else if (total > 0 && masteredCount / total >= 0.75 && (retentionPct === null || retentionPct >= 82)) {
    priority = 'relaxed';
    intervalMultiplier = 1.25;
    dailyNewLimit = Math.max(3, Math.min(8, newCount || 5));
    dailyReviewLimit = 20;
    maxIntervalDays = 90;
    studyDays = [0, 2, 4, 6]; // T2, T4, T6, CN
    headline = 'Duy trì trí nhớ dài hạn (tiết kiệm thời gian)';
    reasons.push(
      `Bạn đã thuộc ${masteredCount}/${total} thẻ${retentionPct !== null ? ` (độ nhớ ${retentionPct}%)` : ''}: có thể giãn thưa 1.25x và chỉ cần ôn 4 buổi/tuần (T2-T4-T6-CN).`
    );
  } else {
    priority = 'standard';
    intervalMultiplier = 1.0;
    dailyNewLimit = newCount > 0 ? Math.min(12, Math.max(5, Math.ceil(newCount / 7))) : 10;
    dailyReviewLimit = 30;
    maxIntervalDays = 60;
    studyDays = [...DEFAULT_STUDY_DAYS];
    reasons.push(
      newCount > 0
        ? `Chủ đề còn ${newCount} thẻ mới: học ${dailyNewLimit} thẻ/ngày sẽ hoàn thành lượt đầu trong khoảng ${Math.ceil(newCount / dailyNewLimit)} ngày.`
        : 'Chủ đề đang ở nhịp độ ôn ổn định theo chuẩn SM-2 (1 → 3 → 7 → 18 ngày).'
    );
    if (dueTodayCount > 0) {
      reasons.push(`Hôm nay có ${dueTodayCount} thẻ cần xử lý trong chủ đề này.`);
    }
  }

  const studyDaysPerWeek = Math.max(1, studyDays.length);
  const rawNewDays = newCount > 0 ? Math.ceil(newCount / Math.max(1, dailyNewLimit)) : 0;
  const estimatedDaysToFinishNew =
    rawNewDays === 0 ? 0 : Math.ceil((rawNewDays * 7) / studyDaysPerWeek);

  const estimatedCardsPerSession = Math.min(
    total,
    Math.min(dailyNewLimit, newCount) + Math.min(dailyReviewLimit, learningCount + overdueCount)
  );
  const estimatedDailyMinutes =
    estimatedCardsPerSession === 0 ? 0 : Math.max(2, Math.ceil((estimatedCardsPerSession * 22) / 60));

  return {
    recommendedSchedule: {
      enabled: true,
      priority,
      dailyNewLimit,
      dailyReviewLimit,
      intervalMultiplier,
      maxIntervalDays,
      studyDays,
      startDate: startDate || undefined,
      startTime: startTime || undefined,
      targetMasteryDate: targetMasteryDate || undefined,
    },
    headline,
    reasons,
    estimatedDaysToFinishNew,
    estimatedDailyMinutes,
    stats: {
      total,
      newCount,
      learningCount,
      masteredCount,
      overdueCount,
      dueTodayCount,
      retentionPct,
    },
  };
}

/**
 * Redistributes overdue / due / new cards of a topic onto its upcoming allowed studyDays
 * respecting dailyNewLimit and dailyReviewLimit so calendar & daily queue stay balanced.
 */
export function rescheduleTopicCards(
  cards: VocabCard[],
  topicId: string,
  schedule: TopicSrsSchedule,
  mode: 'overdue-and-new' | 'all-pending',
  todayStr = getBangkokDateString()
): VocabCard[] {
  const studyDays = schedule.studyDays.length > 0 ? schedule.studyDays : DEFAULT_STUDY_DAYS;
  const maxNewPerDay = Math.max(1, schedule.dailyNewLimit || 10);
  const maxReviewPerDay = Math.max(5, schedule.dailyReviewLimit || 25);
  const timeOfDay =
    schedule.startTime && /^\d{2}:\d{2}$/.test(schedule.startTime) ? schedule.startTime : '08:00';
  const newAnchorDate =
    schedule.startDate && schedule.startDate > todayStr ? schedule.startDate : todayStr;
  const reviewAnchorDate = mode === 'all-pending' ? newAnchorDate : todayStr;

  const getNextStudyDates = (anchorStr: string, countDays = 120): string[] => {
    const allowed = new Set(studyDays);
    const out: string[] = [];
    for (let offset = 0; offset < 365 && out.length < countDays; offset += 1) {
      const d = addDaysToBangkokDate(anchorStr, offset);
      if (allowed.has(getBangkokWeekdayIndex(d))) {
        out.push(d);
      }
    }
    return out.length > 0 ? out : [anchorStr];
  };

  const newStudySlots = getNextStudyDates(newAnchorDate, 120);
  const reviewStudySlots = getNextStudyDates(reviewAnchorDate, 120);
  const newPerDateCount = new Map<string, number>();
  const reviewPerDateCount = new Map<string, number>();

  const nextNewSlot = (): string => {
    for (const d of newStudySlots) {
      const used = newPerDateCount.get(d) ?? 0;
      if (used < maxNewPerDay) {
        newPerDateCount.set(d, used + 1);
        return d;
      }
    }
    return newStudySlots[newStudySlots.length - 1];
  };

  const nextReviewSlot = (): string => {
    for (const d of reviewStudySlots) {
      const used = reviewPerDateCount.get(d) ?? 0;
      if (used < maxReviewPerDay) {
        reviewPerDateCount.set(d, used + 1);
        return d;
      }
    }
    return reviewStudySlots[reviewStudySlots.length - 1];
  };

  return cards.map((card) => {
    if (card.topicId !== topicId) return card;

    const stage = getCardStage(card);
    const overdue = isCardOverdue(card, todayStr);
    const dueToday = isCardDueTodayBangkok(card, todayStr);

    if (stage === 'new') {
      const targetDate = nextNewSlot();
      return {
        ...card,
        nextReviewAt: `${targetDate}T${timeOfDay}:00.000+07:00`,
      };
    }

    if (overdue || (mode === 'all-pending' && dueToday)) {
      const targetDate = nextReviewSlot();
      return {
        ...card,
        nextReviewAt: `${targetDate}T${timeOfDay}:00.000+07:00`,
      };
    }

    // For future cards when mode === 'all-pending', snap to allowed study days (>= newAnchorDate)
    if (mode === 'all-pending') {
      const dueDate = getCardDueDateBangkok(card);
      const baseDate = dueDate < newAnchorDate ? newAnchorDate : dueDate;
      if (baseDate > todayStr) {
        const snapped = snapDateToStudyDays(baseDate, studyDays);
        if (snapped !== dueDate || schedule.startTime) {
          return {
            ...card,
            nextReviewAt: `${snapped}T${timeOfDay}:00.000+07:00`,
          };
        }
      }
    }

    return card;
  });
}
