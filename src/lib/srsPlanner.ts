import {
  AppDataState,
  PracticeLog,
  StudyPlanTask,
  Topic,
  TopicSrsSchedule,
  TopicStudyPriority,
  VocabCard,
} from '../types';
import { buildTodaySessionQueue, getScopedData } from './analytics';
import {
  DEFAULT_STUDY_DAYS,
  getCardDueDateBangkok,
  getCardStage,
  getDefaultTopicSrsSchedule,
  isCardDueTodayBangkok,
  isCardMastered,
  isCardOverdue,
  rescheduleTopicCards,
  snapDateToStudyDays,
  TOPIC_PRIORITY_PRESETS,
} from './srs';
import {
  addDaysToBangkokDate,
  getBangkokDateString,
  getBangkokMonthParts,
  getBangkokWeekdayIndex,
} from './time';

export interface TopicDayPlan {
  topic: Topic;
  dateStr: string;
  totalCardsInTopic: number;
  overdueCount: number;
  dueReviewCount: number;
  newCount: number;
  pastReviewsCount: number;
  totalPlannedCards: number;
  estimatedMinutes: number;
  retentionPct: number | null;
  masteredCount: number;
  isPinned: boolean;
  isSkipped: boolean;
  isRecurringDay: boolean;
  isActive: boolean;
  startDate?: string;
  startTime?: string;
  sourceLabel: string;
}

export type DayWorkloadLevel = 'empty' | 'light' | 'balanced' | 'heavy' | 'overload';

export interface DayScheduleSummary {
  dateStr: string;
  weekdayIdx: number;
  isToday: boolean;
  isPast: boolean;
  isFuture: boolean;
  activeTopics: TopicDayPlan[];
  availableTopics: TopicDayPlan[]; // Topics not active on this date (can be added/pulled)
  skippedTopics: TopicDayPlan[];
  dayTasks: StudyPlanTask[];
  completedTaskCount: number;
  totalTaskMinutes: number;
  totalCards: number;
  totalEstimatedMinutes: number;
  workloadLevel: DayWorkloadLevel;
}

export type SrsRecommendationType =
  | 'must-review'
  | 'due-today'
  | 'pull-from-tomorrow'
  | 'new-starter'
  | 'can-defer';

export interface SrsTopicRecommendation {
  topic: Topic;
  actionType: SrsRecommendationType;
  score: number;
  badgeLabel: string;
  badgeTone: 'rose' | 'amber' | 'blue' | 'teal' | 'purple';
  reason: string;
  overdueCount: number;
  dueCount: number;
  newCount: number;
  retentionPct: number | null;
  isAlreadyScheduledOnDate: boolean;
  suggestedAction: 'review-now' | 'pin-to-date' | 'pull-to-today' | 'defer-to-tomorrow';
  suggestedActionLabel: string;
}

function uniqueSortedDates(dates: string[] | undefined): string[] {
  if (!dates || dates.length === 0) return [];
  return Array.from(new Set(dates)).sort();
}

function diffDays(fromDateStr: string, toDateStr: string): number {
  const fromMs = new Date(`${fromDateStr}T00:00:00Z`).getTime();
  const toMs = new Date(`${toDateStr}T00:00:00Z`).getTime();
  return Math.round((toMs - fromMs) / 86400000);
}

/**
 * Counts how many study-day slots exist between anchorStartStr (inclusive if > todayStr, else exclusive of todayStr)
 * and targetDateStr (exclusive) for estimating remaining new-card rollout onto future dates.
 */
function countStudySlotsBeforeDate(
  todayStr: string,
  anchorStartStr: string,
  targetDateStr: string,
  studyDays: number[]
): number {
  const effectiveFrom = anchorStartStr > todayStr ? anchorStartStr : addDaysToBangkokDate(todayStr, 1);
  const daysDelta = diffDays(effectiveFrom, targetDateStr);
  if (daysDelta <= 0) return 0;
  const allowed = new Set(studyDays.length > 0 ? studyDays : DEFAULT_STUDY_DAYS);
  let slots = 0;
  for (let offset = 0; offset < daysDelta; offset += 1) {
    const d = addDaysToBangkokDate(effectiveFrom, offset);
    if (allowed.has(getBangkokWeekdayIndex(d))) {
      slots += 1;
    }
  }
  return slots;
}

function formatShortVi(dateStr: string): string {
  const [, m, d] = dateStr.split('-');
  return `${d}/${m}`;
}

export function getTasksForDate(tasks: StudyPlanTask[], dateStr: string): StudyPlanTask[] {
  const weekdayIdx = getBangkokWeekdayIndex(dateStr);
  return tasks
    .filter((t) => {
      if (t.repeatDays && t.repeatDays.length > 0) {
        return dateStr >= t.date && t.repeatDays.includes(weekdayIdx);
      }
      return t.date === dateStr;
    })
    .sort((a, b) => {
      const ta = a.startTime || '99:99';
      const tb = b.startTime || '99:99';
      if (ta !== tb) return ta.localeCompare(tb);
      return a.createdAt.localeCompare(b.createdAt);
    });
}

function getTopicStats(topicCards: VocabCard[]) {
  const totalReviews = topicCards.reduce((s, c) => s + c.totalReviews, 0);
  const totalCorrect = topicCards.reduce((s, c) => s + c.correctCount, 0);
  const retentionPct = totalReviews > 0 ? Math.round((totalCorrect / totalReviews) * 100) : null;
  const masteredCount = topicCards.filter(isCardMastered).length;
  return { retentionPct, masteredCount };
}

function getWorkloadLevel(totalCards: number): DayWorkloadLevel {
  if (totalCards <= 0) return 'empty';
  if (totalCards <= 10) return 'light';
  if (totalCards <= 25) return 'balanced';
  if (totalCards <= 40) return 'heavy';
  return 'overload';
}

/**
 * Builds the detailed day schedule for any date (past, today, or future).
 */
export function buildDaySchedule(
  state: AppDataState,
  courseId: string,
  dateStr: string,
  todayStr = getBangkokDateString()
): DayScheduleSummary {
  const { topics, cards, logs } = getScopedData(state, courseId);
  const weekdayIdx = getBangkokWeekdayIndex(dateStr);
  const isToday = dateStr === todayStr;
  const isPast = dateStr < todayStr;
  const isFuture = dateStr > todayStr;

  const cardsByTopic = new Map<string, VocabCard[]>();
  for (const c of cards) {
    const arr = cardsByTopic.get(c.topicId) ?? [];
    arr.push(c);
    cardsByTopic.set(c.topicId, arr);
  }

  // If today, reuse exact queue counts from buildTodaySessionQueue for 100% consistency
  const todayQueue = isToday ? buildTodaySessionQueue(state, courseId, todayStr) : null;
  const todayOverdueByTopic = new Map<string, number>();
  const todayDueByTopic = new Map<string, number>();
  const todayNewByTopic = new Map<string, number>();

  if (todayQueue) {
    for (const c of todayQueue.overdueCards) {
      todayOverdueByTopic.set(c.topicId, (todayOverdueByTopic.get(c.topicId) ?? 0) + 1);
    }
    for (const c of todayQueue.dueReviewCards) {
      todayDueByTopic.set(c.topicId, (todayDueByTopic.get(c.topicId) ?? 0) + 1);
    }
    for (const c of todayQueue.newToLearnCards) {
      todayNewByTopic.set(c.topicId, (todayNewByTopic.get(c.topicId) ?? 0) + 1);
    }
  }

  // Past logs by topic for dateStr
  const pastReviewsByTopic = new Map<string, number>();
  if (!isFuture) {
    for (const log of logs as PracticeLog[]) {
      if (log.date === dateStr && log.topicId) {
        pastReviewsByTopic.set(log.topicId, (pastReviewsByTopic.get(log.topicId) ?? 0) + log.itemsCount);
      }
    }
  }

  const plans: TopicDayPlan[] = topics.map((topic) => {
    const topicCards = cardsByTopic.get(topic.id) ?? [];
    const { retentionPct, masteredCount } = getTopicStats(topicCards);
    const sched = topic.srsSchedule;
    const studyDays = sched?.studyDays?.length ? sched.studyDays : DEFAULT_STUDY_DAYS;
    const isPinned = Boolean(sched?.pinnedDates?.includes(dateStr));
    const isSkipped = Boolean(sched?.skippedDates?.includes(dateStr));
    const isRecurringDay = !sched?.enabled || studyDays.includes(weekdayIdx);
    const dailyNewLimit = sched?.enabled
      ? sched.dailyNewLimit
      : state.settings.dailyNewLimit || 10;
    const topicStartDate = sched?.enabled ? sched.startDate : undefined;
    const topicStartTime = sched?.enabled ? sched.startTime : undefined;
    const isBeforeStartDate = Boolean(topicStartDate && dateStr < topicStartDate && !isPinned);

    let overdueCount = 0;
    let dueReviewCount = 0;
    let newCount = 0;
    const pastReviewsCount = pastReviewsByTopic.get(topic.id) ?? 0;

    if (isPast) {
      const totalPlannedCards = pastReviewsCount;
      return {
        topic,
        dateStr,
        totalCardsInTopic: topicCards.length,
        overdueCount: 0,
        dueReviewCount: 0,
        newCount: 0,
        pastReviewsCount,
        totalPlannedCards,
        estimatedMinutes: totalPlannedCards > 0 ? Math.max(1, Math.ceil((totalPlannedCards * 22) / 60)) : 0,
        retentionPct,
        masteredCount,
        isPinned,
        isSkipped,
        isRecurringDay,
        isActive: pastReviewsCount > 0,
        startDate: topicStartDate,
        startTime: topicStartTime,
        sourceLabel: pastReviewsCount > 0 ? `Đã ôn ${pastReviewsCount} lượt` : 'Chưa ôn',
      };
    }

    if (isToday) {
      overdueCount = todayOverdueByTopic.get(topic.id) ?? 0;
      dueReviewCount = todayDueByTopic.get(topic.id) ?? 0;
      newCount = todayNewByTopic.get(topic.id) ?? 0;
      const totalPlannedCards = overdueCount + dueReviewCount + newCount;
      const isActive = !isSkipped && (totalPlannedCards > 0 || isPinned);

      let sourceLabel = 'Không có thẻ hôm nay';
      if (isSkipped) sourceLabel = 'Đã dời khỏi hôm nay';
      else if (isBeforeStartDate && totalPlannedCards === 0 && topicStartDate)
        sourceLabel = `Bắt đầu từ ${formatShortVi(topicStartDate)}`;
      else if (isPinned && totalPlannedCards === 0) sourceLabel = 'Đã ghim học hôm nay';
      else if (overdueCount > 0) sourceLabel = `Có ${overdueCount} thẻ quá hạn`;
      else if (dueReviewCount > 0) sourceLabel = `Đến hạn SRS hôm nay`;
      else if (newCount > 0) sourceLabel = `Học ${newCount} thẻ mới`;

      return {
        topic,
        dateStr,
        totalCardsInTopic: topicCards.length,
        overdueCount,
        dueReviewCount,
        newCount,
        pastReviewsCount,
        totalPlannedCards,
        estimatedMinutes: totalPlannedCards > 0 ? Math.max(1, Math.ceil((totalPlannedCards * 22) / 60)) : 0,
        retentionPct,
        masteredCount,
        isPinned,
        isSkipped,
        isRecurringDay,
        isActive,
        startDate: topicStartDate,
        startTime: topicStartTime,
        sourceLabel,
      };
    }

    // Future date (dateStr > todayStr)
    const explicitDueReviews = topicCards.filter(
      (c) => c.totalReviews > 0 && getCardDueDateBangkok(c) === dateStr
    );
    const explicitNewOnDate = topicCards.filter(
      (c) => getCardStage(c) === 'new' && getCardDueDateBangkok(c) === dateStr
    );

    dueReviewCount = explicitDueReviews.length;
    newCount = isBeforeStartDate ? 0 : explicitNewOnDate.length;

    // Project unscheduled/today-pending new cards forward onto upcoming allowed study days
    // respecting startDate so staggered topics display accurately across week/month views.
    const daysAhead = diffDays(todayStr, dateStr);
    if (!isSkipped && !isBeforeStartDate && daysAhead <= 60) {
      const anchorStart =
        topicStartDate && topicStartDate > todayStr ? topicStartDate : todayStr;
      const pendingNewPool = topicCards.filter(
        (c) => getCardStage(c) === 'new' && getCardDueDateBangkok(c) <= todayStr
      ).length;
      const todayConsumed = anchorStart > todayStr ? 0 : todayNewByTopic.get(topic.id) ?? 0;
      const remainingToRollout = Math.max(0, pendingNewPool - todayConsumed);

      if (remainingToRollout > 0 && (isPinned || isRecurringDay)) {
        const priorSlots = countStudySlotsBeforeDate(todayStr, anchorStart, dateStr, studyDays);
        const unallocated = Math.max(0, remainingToRollout - priorSlots * dailyNewLimit);
        const projectedNew = Math.min(dailyNewLimit, unallocated);
        newCount = Math.max(newCount, projectedNew);
      }
    }

    const totalPlannedCards = dueReviewCount + newCount;
    const hasCustomWeekPattern = Boolean(sched?.enabled && studyDays.length < 7);
    const isActive =
      !isSkipped &&
      (isPinned ||
        totalPlannedCards > 0 ||
        (!isBeforeStartDate &&
          hasCustomWeekPattern &&
          isRecurringDay &&
          topicCards.length > masteredCount));

    let sourceLabel = 'Chưa xếp lịch';
    if (isSkipped) sourceLabel = 'Đã bỏ qua ngày này';
    else if (isBeforeStartDate && topicStartDate)
      sourceLabel = `Bắt đầu từ ${formatShortVi(topicStartDate)}`;
    else if (isPinned) sourceLabel = 'Đã ghim học ngày này';
    else if (dueReviewCount > 0) sourceLabel = `Đến hạn SRS (${dueReviewCount} ôn)`;
    else if (newCount > 0) sourceLabel = `Dự kiến ${newCount} thẻ mới`;
    else if (hasCustomWeekPattern && isRecurringDay) sourceLabel = 'Theo lịch tuần đã chọn';

    return {
      topic,
      dateStr,
      totalCardsInTopic: topicCards.length,
      overdueCount: 0,
      dueReviewCount,
      newCount,
      pastReviewsCount: 0,
      totalPlannedCards,
      estimatedMinutes: totalPlannedCards > 0 ? Math.max(1, Math.ceil((totalPlannedCards * 22) / 60)) : 0,
      retentionPct,
      masteredCount,
      isPinned,
      isSkipped,
      isRecurringDay,
      isActive,
      startDate: topicStartDate,
      startTime: topicStartTime,
      sourceLabel,
    };
  });

  const activeTopics = plans
    .filter((p) => p.isActive)
    .sort((a, b) => {
      if (a.startTime && b.startTime && a.startTime !== b.startTime) {
        return a.startTime.localeCompare(b.startTime);
      }
      if (a.startTime && !b.startTime) return -1;
      if (!a.startTime && b.startTime) return 1;
      if (b.overdueCount !== a.overdueCount) return b.overdueCount - a.overdueCount;
      if (a.isPinned !== b.isPinned) return a.isPinned ? -1 : 1;
      if (b.totalPlannedCards !== a.totalPlannedCards) return b.totalPlannedCards - a.totalPlannedCards;
      return a.topic.title.localeCompare(b.topic.title);
    });

  const skippedTopics = plans.filter((p) => p.isSkipped);
  const availableTopics = plans
    .filter((p) => !p.isActive)
    .sort((a, b) => b.totalCardsInTopic - a.totalCardsInTopic || a.topic.title.localeCompare(b.topic.title));

  const dayTasks = getTasksForDate(state.studyTasks ?? [], dateStr);
  const completedTaskCount = dayTasks.filter((t) => t.completedDates.includes(dateStr)).length;
  const totalTaskMinutes = dayTasks.reduce((s, t) => s + (t.durationMin || 15), 0);

  const totalCards = activeTopics.reduce((s, p) => s + p.totalPlannedCards, 0);
  const totalEstimatedMinutes = activeTopics.reduce((s, p) => s + p.estimatedMinutes, 0);
  const effectiveLoadScore = totalCards + Math.round(totalTaskMinutes * 0.6);

  return {
    dateStr,
    weekdayIdx,
    isToday,
    isPast,
    isFuture,
    activeTopics,
    availableTopics,
    skippedTopics,
    dayTasks,
    completedTaskCount,
    totalTaskMinutes,
    totalCards,
    totalEstimatedMinutes,
    workloadLevel: getWorkloadLevel(effectiveLoadScore),
  };
}

/**
 * Builds a 7-day Monday..Sunday schedule starting at `weekStartDateStr`.
 */
export function buildWeekSchedule(
  state: AppDataState,
  courseId: string,
  weekStartDateStr: string,
  todayStr = getBangkokDateString()
): DayScheduleSummary[] {
  const days: DayScheduleSummary[] = [];
  for (let i = 0; i < 7; i += 1) {
    const d = addDaysToBangkokDate(weekStartDateStr, i);
    days.push(buildDaySchedule(state, courseId, d, todayStr));
  }
  return days;
}

/**
 * Builds a map of `YYYY-MM-DD -> DayScheduleSummary` for an entire month.
 */
export function buildMonthSchedule(
  state: AppDataState,
  courseId: string,
  year: number,
  monthIndex0: number,
  todayStr = getBangkokDateString()
): Map<string, DayScheduleSummary> {
  const { daysInMonth, monthPrefix } = getBangkokMonthParts(year, monthIndex0);
  const map = new Map<string, DayScheduleSummary>();
  for (let day = 1; day <= daysInMonth; day += 1) {
    const dateStr = `${monthPrefix}-${String(day).padStart(2, '0')}`;
    map.set(dateStr, buildDaySchedule(state, courseId, dateStr, todayStr));
  }
  return map;
}

/**
 * Generates SRS-based topic recommendations for a specific date (`targetDateStr`):
 * helps decide WHICH topics belong to today, which tomorrow topics should be pulled to today,
 * and which low-urgency topics can be deferred if overloaded.
 */
export function buildSrsDailyRecommendations(
  state: AppDataState,
  courseId: string,
  targetDateStr = getBangkokDateString(),
  todayStr = getBangkokDateString()
): SrsTopicRecommendation[] {
  const { topics, cards } = getScopedData(state, courseId);
  const targetDay = buildDaySchedule(state, courseId, targetDateStr, todayStr);
  const tomorrowStr = addDaysToBangkokDate(todayStr, 1);
  const tomorrowDay = buildDaySchedule(state, courseId, tomorrowStr, todayStr);

  const targetActiveMap = new Map(targetDay.activeTopics.map((p) => [p.topic.id, p]));
  const tomorrowActiveMap = new Map(tomorrowDay.activeTopics.map((p) => [p.topic.id, p]));
  const isTargetToday = targetDateStr === todayStr;

  const recs: SrsTopicRecommendation[] = [];

  for (const topic of topics) {
    const topicCards = cards.filter((c) => c.topicId === topic.id);
    if (topicCards.length === 0) continue;

    const { retentionPct, masteredCount } = getTopicStats(topicCards);
    const overdueCount = topicCards.filter((c) => isCardOverdue(c, todayStr)).length;
    const dueOnTarget = topicCards.filter((c) =>
      isTargetToday
        ? c.totalReviews > 0 && isCardDueTodayBangkok(c, todayStr) && !isCardOverdue(c, todayStr)
        : c.totalReviews > 0 && getCardDueDateBangkok(c) === targetDateStr
    ).length;
    const newRemaining = topicCards.filter((c) => getCardStage(c) === 'new').length;
    const tomorrowPlan = tomorrowActiveMap.get(topic.id);
    const targetPlan = targetActiveMap.get(topic.id);
    const isAlreadyOnTarget = Boolean(targetPlan);

    // 1. Overdue cards -> highest SRS urgency
    if (isTargetToday && overdueCount > 0) {
      const score = Math.min(100, 65 + overdueCount * 4 + (retentionPct !== null && retentionPct < 75 ? 12 : 0));
      recs.push({
        topic,
        actionType: 'must-review',
        score,
        badgeLabel: 'Ưu tiên cao (Quá hạn)',
        badgeTone: 'rose',
        reason: `Có ${overdueCount} thẻ quá hạn SM-2${retentionPct !== null ? ` (độ nhớ ${retentionPct}%)` : ''}. Cần ôn sớm để chặn đường cong quên.`,
        overdueCount,
        dueCount: dueOnTarget,
        newCount: targetPlan?.newCount ?? 0,
        retentionPct,
        isAlreadyScheduledOnDate: isAlreadyOnTarget,
        suggestedAction: isAlreadyOnTarget ? 'review-now' : 'pin-to-date',
        suggestedActionLabel: isAlreadyOnTarget ? 'Ôn ngay' : 'Thêm vào hôm nay',
      });
      continue;
    }

    // 2. Cards due right on targetDateStr (or low retention)
    if (dueOnTarget > 0) {
      const lowRetention = retentionPct !== null && retentionPct < 75;
      const score = Math.min(95, 55 + dueOnTarget * 3 + (lowRetention ? 15 : 0));
      recs.push({
        topic,
        actionType: 'due-today',
        score,
        badgeLabel: lowRetention ? 'Cần củng cố SRS' : 'Đúng nhịp SM-2',
        badgeTone: lowRetention ? 'amber' : 'teal',
        reason: `Có ${dueOnTarget} thẻ đến đúng điểm lặp lại SM-2${lowRetention ? ` và độ nhớ đang thấp (${retentionPct}%)` : ''}.`,
        overdueCount,
        dueCount: dueOnTarget,
        newCount: targetPlan?.newCount ?? 0,
        retentionPct,
        isAlreadyScheduledOnDate: isAlreadyOnTarget,
        suggestedAction: isAlreadyOnTarget ? 'review-now' : 'pin-to-date',
        suggestedActionLabel: isAlreadyOnTarget
          ? 'Ôn ngay'
          : isTargetToday
            ? 'Thêm vào hôm nay'
            : 'Ghim vào ngày này',
      });
      continue;
    }

    // 3. When viewing Today: pull from Tomorrow if Tomorrow is heavier or Today has room
    if (
      isTargetToday &&
      !isAlreadyOnTarget &&
      tomorrowPlan &&
      tomorrowPlan.totalPlannedCards > 0
    ) {
      const tomorrowHeavy = tomorrowDay.totalCards >= 18 || tomorrowDay.activeTopics.length >= 3;
      const score = tomorrowHeavy ? 72 : 52;
      recs.push({
        topic,
        actionType: 'pull-from-tomorrow',
        score,
        badgeLabel: 'Học sớm từ hôm sau',
        badgeTone: 'blue',
        reason: tomorrowHeavy
          ? `Ngày mai đang dồn ${tomorrowDay.totalCards} thẻ (${tomorrowDay.activeTopics.length} chủ đề). Kéo chủ đề này (${tomorrowPlan.totalPlannedCards} thẻ) sang học hôm nay sẽ cân bằng tải.`
          : `Hôm sau có ${tomorrowPlan.totalPlannedCards} thẻ thuộc chủ đề này — bạn có thể kéo sang học trước hôm nay.`,
        overdueCount: 0,
        dueCount: tomorrowPlan.dueReviewCount,
        newCount: tomorrowPlan.newCount,
        retentionPct,
        isAlreadyScheduledOnDate: false,
        suggestedAction: 'pull-to-today',
        suggestedActionLabel: 'Kéo sang hôm nay',
      });
      continue;
    }

    // 4. Can defer if Today is heavy and topic is high mastery with 0 overdue
    if (
      isTargetToday &&
      isAlreadyOnTarget &&
      targetDay.totalCards >= 20 &&
      overdueCount === 0 &&
      dueOnTarget === 0 &&
      topicCards.length > 0 &&
      masteredCount / topicCards.length >= 0.65
    ) {
      recs.push({
        topic,
        actionType: 'can-defer',
        score: 45,
        badgeLabel: 'Có thể dời sang hôm sau',
        badgeTone: 'purple',
        reason: `Đã thuộc ${masteredCount}/${topicCards.length} thẻ và không có thẻ quá hạn. Có thể dời sang ngày mai để giảm tải hôm nay (${targetDay.totalCards} thẻ).`,
        overdueCount: 0,
        dueCount: 0,
        newCount: targetPlan?.newCount ?? 0,
        retentionPct,
        isAlreadyScheduledOnDate: true,
        suggestedAction: 'defer-to-tomorrow',
        suggestedActionLabel: 'Dời sang hôm sau',
      });
      continue;
    }

    // 5. Topic with unlearned new cards waiting
    if (newRemaining > 0) {
      const score = isAlreadyOnTarget ? 50 : 42;
      recs.push({
        topic,
        actionType: 'new-starter',
        score,
        badgeLabel: isAlreadyOnTarget ? 'Đang nạp từ mới' : 'Nên khởi động từ mới',
        badgeTone: 'blue',
        reason: `Còn ${newRemaining}/${topicCards.length} thẻ mới chưa học lần đầu — nên phân bổ mỗi ngày một ít vào lịch SRS.`,
        overdueCount,
        dueCount: dueOnTarget,
        newCount: newRemaining,
        retentionPct,
        isAlreadyScheduledOnDate: isAlreadyOnTarget,
        suggestedAction: isAlreadyOnTarget ? 'review-now' : 'pin-to-date',
        suggestedActionLabel: isAlreadyOnTarget
          ? 'Ôn ngay'
          : isTargetToday
            ? 'Thêm vào hôm nay'
            : 'Xếp vào ngày này',
      });
    }
  }

  return recs.sort((a, b) => b.score - a.score || a.topic.title.localeCompare(b.topic.title));
}

/**
 * Computes updated topic schedule + cards when adding, pulling, or moving a topic between dates.
 */
export function computeTopicDateAssignment(
  cards: VocabCard[],
  topic: Topic,
  options: {
    targetDate: string;
    sourceDate?: string; // if moving from another date (e.g., tomorrow -> today, or today -> tomorrow)
    mode: 'add-or-pull' | 'move' | 'remove';
  },
  globalDailyNewLimit = 10,
  todayStr = getBangkokDateString()
): {
  nextSchedule: TopicSrsSchedule;
  nextCards: VocabCard[];
} {
  const base = topic.srsSchedule
    ? {
        ...getDefaultTopicSrsSchedule(globalDailyNewLimit),
        ...topic.srsSchedule,
      }
    : getDefaultTopicSrsSchedule(globalDailyNewLimit);

  let pinned = new Set(uniqueSortedDates(base.pinnedDates));
  let skipped = new Set(uniqueSortedDates(base.skippedDates));
  let nextCards = cards;

  const { targetDate, sourceDate, mode } = options;

  if (mode === 'remove') {
    pinned.delete(targetDate);
    skipped.add(targetDate);

    // If removing from todayStr, push today's due/overdue cards of this topic to tomorrow so queue & calendar stay aligned
    if (targetDate === todayStr) {
      const tomorrowStr = addDaysToBangkokDate(todayStr, 1);
      const tomorrowIso = `${tomorrowStr}T08:00:00.000+07:00`;
      nextCards = cards.map((c) =>
        c.topicId === topic.id && isCardDueTodayBangkok(c, todayStr)
          ? { ...c, nextReviewAt: tomorrowIso }
          : c
      );
    }

    return {
      nextSchedule: {
        ...base,
        enabled: true,
        pinnedDates: Array.from(pinned).sort(),
        skippedDates: Array.from(skipped).sort(),
        updatedAt: new Date().toISOString(),
      },
      nextCards,
    };
  }

  // mode === 'add-or-pull' or 'move'
  pinned.add(targetDate);
  skipped.delete(targetDate);

  if (mode === 'move' && sourceDate && sourceDate !== targetDate) {
    pinned.delete(sourceDate);
    skipped.add(sourceDate);
  }

  const targetIso =
    targetDate === todayStr
      ? new Date().toISOString()
      : `${targetDate}T08:00:00.000+07:00`;

  const dailyNewLimit = Math.max(1, base.dailyNewLimit || globalDailyNewLimit);

  if (targetDate === todayStr) {
    // Pulling/adding to Today:
    // 1) Move cards due on sourceDate (if provided) or due tomorrow to today immediately.
    const effectiveSource = sourceDate || addDaysToBangkokDate(todayStr, 1);
    let movedCount = 0;

    nextCards = cards.map((c) => {
      if (c.topicId !== topic.id) return c;
      const dueDate = getCardDueDateBangkok(c);
      if (dueDate === effectiveSource) {
        movedCount += 1;
        return { ...c, nextReviewAt: targetIso };
      }
      return c;
    });

    // 2) If still no cards of this topic are due today, pull earliest future review/new cards (up to dailyNewLimit)
    const alreadyDueToday = nextCards.filter(
      (c) => c.topicId === topic.id && isCardDueTodayBangkok(c, todayStr)
    ).length;

    if (movedCount === 0 && alreadyDueToday === 0) {
      const futureIds = new Set(
        nextCards
          .filter((c) => c.topicId === topic.id && getCardDueDateBangkok(c) > todayStr)
          .sort((a, b) => new Date(a.nextReviewAt).getTime() - new Date(b.nextReviewAt).getTime())
          .slice(0, dailyNewLimit)
          .map((c) => c.id)
      );
      if (futureIds.size > 0) {
        nextCards = nextCards.map((c) =>
          futureIds.has(c.id) ? { ...c, nextReviewAt: targetIso } : c
        );
      }
    }
  } else if (sourceDate && mode === 'move') {
    // Moving from sourceDate (e.g. Today) -> future targetDate (e.g. Tomorrow)
    nextCards = cards.map((c) => {
      if (c.topicId !== topic.id) return c;
      const isDueOnSource =
        sourceDate === todayStr
          ? isCardDueTodayBangkok(c, todayStr)
          : getCardDueDateBangkok(c) === sourceDate;
      if (isDueOnSource) {
        return { ...c, nextReviewAt: targetIso };
      }
      return c;
    });
  } else if (targetDate > todayStr) {
    // Adding a topic to a specific future date without wiping today's queue:
    // Schedule up to `dailyNewLimit` unstarted new cards if none are scheduled on targetDate yet,
    // or let pinnedDates surface it on the calendar cleanly.
    const hasCardsOnTarget = cards.some(
      (c) => c.topicId === topic.id && getCardDueDateBangkok(c) === targetDate
    );
    if (!hasCardsOnTarget) {
      const unstartedIds = new Set(
        cards
          .filter((c) => c.topicId === topic.id && getCardStage(c) === 'new')
          .slice(0, Math.min(dailyNewLimit, 5))
          .map((c) => c.id)
      );
      // Only shift future-dated new cards so we don't accidentally remove Today's cards if user only clicked "+ Thêm vào ngày X"
      const futureUnstartedIds = new Set(
        cards
          .filter(
            (c) =>
              c.topicId === topic.id &&
              getCardStage(c) === 'new' &&
              getCardDueDateBangkok(c) > todayStr
          )
          .slice(0, dailyNewLimit)
          .map((c) => c.id)
      );
      const idsToMove = futureUnstartedIds.size > 0 ? futureUnstartedIds : new Set<string>();
      if (idsToMove.size > 0) {
        nextCards = cards.map((c) =>
          idsToMove.has(c.id) ? { ...c, nextReviewAt: targetIso } : c
        );
      } else {
        // Keep unstartedIds untouched if they are already due today; pinnedDates still shows the topic on targetDate
        void unstartedIds;
      }
    }
  }

  return {
    nextSchedule: {
      ...base,
      enabled: true,
      pinnedDates: Array.from(pinned).sort(),
      skippedDates: Array.from(skipped).sort(),
      updatedAt: new Date().toISOString(),
    },
    nextCards,
  };
}

export interface GlobalSrsBatchOptions {
  strategy: 'smart-stagger' | 'uniform';
  priority: TopicStudyPriority;
  dailyNewPerTopic: number;
  dailyReviewLimit: number;
  intervalMultiplier: number;
  maxIntervalDays: number;
  studyDays: number[];
  startDate: string; // YYYY-MM-DD base start date
  staggerDays: number; // 0 = same day, 1..7 = stagger non-urgent topics across days
  baseStartTime?: string; // HH:mm e.g. "07:30" ("" keeps or clears)
  timeSlotStepMin?: number; // minutes step between topics (e.g. 20)
  targetMasteryDate?: string;
  rescheduleMode: 'none' | 'overdue-and-new' | 'all-pending';
}

function addMinutesToTimeStr(baseTime: string, addMinutes: number): string {
  const [hh, mm] = baseTime.split(':').map(Number);
  if (!Number.isFinite(hh) || !Number.isFinite(mm)) return baseTime;
  const total = ((hh * 60 + mm + addMinutes) % 1440 + 1440) % 1440;
  const nextH = String(Math.floor(total / 60)).padStart(2, '0');
  const nextM = String(total % 60).padStart(2, '0');
  return `${nextH}:${nextM}`;
}

/**
 * Batch-configures and optimizes SRS across all provided topics according to either:
 * - 'smart-stagger': Adaptive SM-2 priority per topic + automatic staggered start dates for unstarted topics
 * - 'uniform': Applies user's exact SRS preset/parameters across all topics with optional start-date & time staggering
 */
export function buildGlobalSrsUpdateState(
  topics: Topic[],
  cards: VocabCard[],
  options: GlobalSrsBatchOptions,
  globalDailyNewLimit = 10,
  todayStr = getBangkokDateString()
): { nextTopics: Topic[]; nextCards: VocabCard[] } {
  let workingCards = [...cards];
  const baseStudyDays =
    options.studyDays && options.studyDays.length > 0 ? options.studyDays : [...DEFAULT_STUDY_DAYS];
  const baseStart = options.startDate && /^\d{4}-\d{2}-\d{2}$/.test(options.startDate)
    ? options.startDate
    : todayStr;

  // Rank topics by SRS urgency so overdue & active topics get earlier slots
  const ranked = topics
    .map((topic) => {
      const topicCards = workingCards.filter((c) => c.topicId === topic.id);
      const { retentionPct, masteredCount } = getTopicStats(topicCards);
      const overdueCount = topicCards.filter((c) => isCardOverdue(c, todayStr)).length;
      const dueTodayCount = topicCards.filter((c) => isCardDueTodayBangkok(c, todayStr)).length;
      const newCount = topicCards.filter((c) => getCardStage(c) === 'new').length;
      const startedCount = topicCards.length - newCount;
      const urgency =
        overdueCount * 100 +
        (retentionPct !== null && retentionPct < 75 ? 50 : 0) +
        dueTodayCount * 10 +
        (startedCount > 0 && masteredCount < topicCards.length ? 20 : 0);
      return {
        topic,
        topicCards,
        retentionPct,
        masteredCount,
        overdueCount,
        dueTodayCount,
        newCount,
        startedCount,
        urgency,
      };
    })
    .sort((a, b) => b.urgency - a.urgency || a.topic.title.localeCompare(b.topic.title));

  let staggerSlotIdx = 0;
  const updatedById = new Map<string, Topic>();

  ranked.forEach((entry, idx) => {
    const {
      topic,
      topicCards,
      retentionPct,
      masteredCount,
      overdueCount,
      dueTodayCount,
      startedCount,
    } = entry;

    if (topicCards.length === 0) {
      updatedById.set(topic.id, topic);
      return;
    }

    const base = topic.srsSchedule
      ? { ...getDefaultTopicSrsSchedule(globalDailyNewLimit), ...topic.srsSchedule }
      : getDefaultTopicSrsSchedule(globalDailyNewLimit);

    const computedTime =
      options.baseStartTime && /^\d{2}:\d{2}$/.test(options.baseStartTime)
        ? addMinutesToTimeStr(options.baseStartTime, idx * (options.timeSlotStepMin ?? 0))
        : options.baseStartTime === ''
          ? undefined
          : base.startTime;

    let nextSched: TopicSrsSchedule;

    if (options.strategy === 'uniform') {
      const rawStart =
        options.staggerDays > 0
          ? addDaysToBangkokDate(baseStart, idx * options.staggerDays)
          : baseStart;
      const snappedStart = snapDateToStudyDays(rawStart, baseStudyDays);

      nextSched = {
        ...base,
        enabled: true,
        priority: options.priority,
        dailyNewLimit: Math.max(1, options.dailyNewPerTopic),
        dailyReviewLimit: Math.max(5, options.dailyReviewLimit),
        intervalMultiplier: options.intervalMultiplier,
        maxIntervalDays: options.maxIntervalDays,
        studyDays: [...baseStudyDays],
        startDate: snappedStart,
        startTime: computedTime,
        targetMasteryDate: options.targetMasteryDate || undefined,
        updatedAt: new Date().toISOString(),
      };
    } else {
      // 'smart-stagger'
      const isUrgent = overdueCount > 0 || (retentionPct !== null && retentionPct < 75);
      const isMasteredMostly =
        topicCards.length > 0 && masteredCount / topicCards.length >= 0.75 && dueTodayCount === 0;
      const isUnstarted = startedCount === 0;

      let topicStart = baseStart;
      if (!isUrgent && isUnstarted && options.staggerDays > 0) {
        topicStart = snapDateToStudyDays(
          addDaysToBangkokDate(baseStart, staggerSlotIdx * options.staggerDays),
          baseStudyDays
        );
        staggerSlotIdx += 1;
      } else if (!isUrgent && isUnstarted && staggerSlotIdx === 0) {
        staggerSlotIdx += 1;
      }

      if (isUrgent) {
        nextSched = {
          ...base,
          enabled: true,
          priority: 'intensive',
          dailyNewLimit: Math.max(3, Math.min(options.dailyNewPerTopic, 8)),
          dailyReviewLimit: Math.max(20, options.dailyReviewLimit),
          intervalMultiplier: 0.8,
          maxIntervalDays: 30,
          studyDays: [...baseStudyDays],
          startDate: todayStr,
          startTime: computedTime,
          targetMasteryDate: options.targetMasteryDate || base.targetMasteryDate,
          pinnedDates: Array.from(new Set([...(base.pinnedDates ?? []), todayStr])).sort(),
          skippedDates: (base.skippedDates ?? []).filter((d) => d !== todayStr),
          updatedAt: new Date().toISOString(),
        };
      } else if (isMasteredMostly) {
        const relaxedDays = baseStudyDays.length === 7 ? [0, 2, 4, 6] : [...baseStudyDays];
        nextSched = {
          ...base,
          enabled: true,
          priority: 'relaxed',
          dailyNewLimit: Math.max(3, Math.min(options.dailyNewPerTopic, 6)),
          dailyReviewLimit: Math.max(15, options.dailyReviewLimit),
          intervalMultiplier: 1.25,
          maxIntervalDays: 90,
          studyDays: relaxedDays,
          startDate: topicStart,
          startTime: computedTime,
          targetMasteryDate: options.targetMasteryDate || base.targetMasteryDate,
          updatedAt: new Date().toISOString(),
        };
      } else {
        const preset = TOPIC_PRIORITY_PRESETS[options.priority] ?? TOPIC_PRIORITY_PRESETS.standard;
        nextSched = {
          ...base,
          enabled: true,
          priority: options.priority,
          dailyNewLimit: Math.max(1, options.dailyNewPerTopic),
          dailyReviewLimit: Math.max(10, options.dailyReviewLimit),
          intervalMultiplier: preset.multiplier,
          maxIntervalDays: preset.defaultMaxInterval ?? 60,
          studyDays: [...baseStudyDays],
          startDate: topicStart,
          startTime: computedTime,
          targetMasteryDate: options.targetMasteryDate || base.targetMasteryDate,
          updatedAt: new Date().toISOString(),
        };
      }
    }

    if (options.rescheduleMode !== 'none') {
      workingCards = rescheduleTopicCards(
        workingCards,
        topic.id,
        nextSched,
        options.rescheduleMode,
        todayStr
      );
    }

    updatedById.set(topic.id, { ...topic, srsSchedule: nextSched });
  });

  const nextTopics = topics.map((t) => updatedById.get(t.id) ?? t);
  return { nextTopics, nextCards: workingCards };
}

/**
 * Auto-balances topics for the current week according to SRS urgency:
 * - Overdue & low-retention topics get Today + full week study days
 * - Unstarted new topics stagger every 1-2 days when many topics exist
 * - High-mastery topics get alternating days (T2-T4-T6-CN)
 */
export function buildAutoOptimizedState(
  topics: Topic[],
  cards: VocabCard[],
  globalDailyNewLimit = 10,
  todayStr = getBangkokDateString()
): { nextTopics: Topic[]; nextCards: VocabCard[] } {
  const unstartedCount = topics.filter((t) => {
    const tc = cards.filter((c) => c.topicId === t.id);
    return tc.length > 0 && tc.every((c) => getCardStage(c) === 'new');
  }).length;
  const perTopicNew = Math.max(4, Math.min(10, Math.round(globalDailyNewLimit * 0.7)));

  return buildGlobalSrsUpdateState(
    topics,
    cards,
    {
      strategy: 'smart-stagger',
      priority: 'standard',
      dailyNewPerTopic: perTopicNew,
      dailyReviewLimit: 30,
      intervalMultiplier: 1.0,
      maxIntervalDays: 60,
      studyDays: [...DEFAULT_STUDY_DAYS],
      startDate: todayStr,
      staggerDays: unstartedCount >= 3 ? 2 : unstartedCount === 2 ? 1 : 0,
      rescheduleMode: 'overdue-and-new',
    },
    globalDailyNewLimit,
    todayStr
  );
}
