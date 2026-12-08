import { SrsQuality, VocabCard } from '../types';
import {
  getBangkokDateString,
  getEndOfBangkokDayMs,
  getStartOfBangkokDayMs,
} from './time';

/**
 * SM-2 Spaced Repetition calculation.
 * quality: 1 (Again), 3 (Hard), 4 (Good), 5 (Easy)
 */
export function calculateNextReview(card: VocabCard, quality: SrsQuality): VocabCard {
  const now = new Date();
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
    repetitions += 1;
  }

  // Standard SM-2 ease factor update
  const delta = 0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02);
  easeFactor = Math.max(1.3, Number((easeFactor + delta).toFixed(2)));

  const nextDate = new Date(now);
  if (interval === 0) {
    // Review again in 10 minutes
    nextDate.setMinutes(nextDate.getMinutes() + 10);
  } else {
    nextDate.setDate(nextDate.getDate() + interval);
  }

  return {
    ...card,
    easeFactor,
    interval,
    repetitions,
    nextReviewAt: nextDate.toISOString(),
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

export function formatIntervalLabel(card: VocabCard, quality: SrsQuality): string {
  const simulated = calculateNextReview(card, quality);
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
