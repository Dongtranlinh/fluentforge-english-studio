import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CalendarClock,
  CalendarRange,
  Check,
  CheckSquare,
  Eye,
  Headphones,
  Keyboard,
  Layers,
  ListFilter,
  Maximize2,
  MessageSquare,
  Mic,
  Pencil,
  PenTool,
  RotateCw,
  Shuffle,
  Volume2,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { FocusExpandBox } from '../common/FocusExpandBox';
import { buildTodayCompletedSummary, buildTodaySessionQueue } from '../../lib/analytics';
import { formatIntervalLabel, getDueCards, TOPIC_PRIORITY_PRESETS } from '../../lib/srs';
import { speakText } from '../../lib/speech';
import { ReviewSubMode, SrsQuality, Topic } from '../../types';
import { TopicSrsScheduleModal } from '../common/TopicSrsScheduleModal';
import { CombinedReviewMode } from './review/CombinedReviewMode';
import { IeltsDialogueReviewMode } from './review/IeltsDialogueReviewMode';
import { GrammarReviewMode } from './review/GrammarReviewMode';
import { ReadingClozeReviewMode } from './review/ReadingClozeReviewMode';
import { TestQuizReviewMode } from './review/TestQuizReviewMode';
import { DictationReviewMode } from './review/DictationReviewMode';
import { ReviewSchedulePlanner } from './review/ReviewSchedulePlanner';
import { SpeakingMode } from './practice/SpeakingMode';

type FlashcardSize = 'sm' | 'md' | 'lg';

const FLASHCARD_SIZE_STORAGE_KEY = 'fluentforge_flashcard_size';

const REVIEW_MODES: {
  id: Exclude<ReviewSubMode, 'schedule'>;
  label: string;
  desc: string;
  icon: React.ReactNode;
}[] = [
  {
    id: 'flashcard',
    label: 'Flashcard (SRS)',
    desc: 'Lật thẻ ghi nhớ theo thuật toán SM-2, hỗ trợ phím tắt & đổi kích thước.',
    icon: <Layers size={18} />,
  },
  {
    id: 'combined',
    label: 'Kết hợp',
    desc: 'Luyện nối tiếp tất cả kỹ năng cho bộ thẻ hiện tại (tự bỏ qua phần thiếu).',
    icon: <Shuffle size={18} />,
  },
  {
    id: 'speaking',
    label: 'Speaking',
    desc: 'Nghe mẫu bản xứ, đọc to (Shadowing) và chấm khớp từng từ.',
    icon: <Mic size={18} />,
  },
  {
    id: 'ielts-dialogue',
    label: 'Hội thoại',
    desc: 'AI tự thiết kế hội thoại chuẩn IELTS Part 1, 2, 3 & Roleplay theo chủ đề.',
    icon: <MessageSquare size={18} />,
  },
  {
    id: 'grammar',
    label: 'Dịch câu',
    desc: 'Luyện dịch Anh → Việt, Việt → Anh, rồi điền câu kèm Combo & bộ đếm giờ.',
    icon: <PenTool size={18} />,
  },
  {
    id: 'reading-cloze',
    label: 'Đọc hiểu',
    desc: 'Tự thiết kế hoặc AI tự tạo bài điền từ & đọc hiểu trắc nghiệm đúng chủ đề.',
    icon: <BookOpen size={18} />,
  },
  {
    id: 'test',
    label: 'Test / Game',
    desc: 'Làm bài Test trắc nghiệm tổng hợp & Mini-game ghép cặp phản xạ.',
    icon: <CheckSquare size={18} />,
  },
  {
    id: 'dictation',
    label: 'Nghe Chép',
    desc: 'Nghe câu chứa từ vựng và chép chính tả kèm các phím tắt nhanh.',
    icon: <Headphones size={18} />,
  },
];

export const TopicsFlashcardTab: React.FC = () => {
  const {
    state,
    selectedCourseId,
    selectedTopicId,
    setSelectedTopicId,
    flashcardMode,
    setFlashcardMode,
    reviewSubMode,
    setReviewSubMode,
    reviewFocusActive,
    setReviewFocusActive,
    reviewCard,
    openLibraryEditor,
    openReviewSchedule,
  } = useApp();

  const [studyScope, setStudyScope] = useState<'due' | 'all'>('all');
  const [todayTopicFilterId, setTodayTopicFilterId] = useState<string>('all');
  const [reviewCompletedToday, setReviewCompletedToday] = useState(false);
  const [isFlipped, setIsFlipped] = useState(false);
  const [cardCursor, setCardCursor] = useState(0);
  const [cardShownAt, setCardShownAt] = useState(() => Date.now());
  const [scheduleTopic, setScheduleTopic] = useState<Topic | null>(null);
  const [flashcardSize, setFlashcardSize] = useState<FlashcardSize>(() => {
    try {
      const saved = localStorage.getItem(FLASHCARD_SIZE_STORAGE_KEY);
      if (saved === 'sm' || saved === 'md' || saved === 'lg') return saved;
    } catch {
      // ignore storage errors
    }
    return 'md';
  });

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [reviewSubMode, reviewFocusActive]);

  const handleChangeFlashcardSize = (size: FlashcardSize) => {
    setFlashcardSize(size);
    try {
      localStorage.setItem(FLASHCARD_SIZE_STORAGE_KEY, size);
    } catch {
      // ignore
    }
  };

  const scopedTopics = useMemo(
    () =>
      selectedCourseId === 'all'
        ? state.topics
        : state.topics.filter((t) => t.courseId === selectedCourseId),
    [state.topics, selectedCourseId]
  );

  const scopedAllCards = useMemo(() => {
    const topicIds = new Set(scopedTopics.map((t) => t.id));
    return state.cards.filter((c) =>
      flashcardMode === 'topic' && selectedTopicId !== 'all'
        ? c.topicId === selectedTopicId
        : topicIds.has(c.topicId)
    );
  }, [scopedTopics, state.cards, flashcardMode, selectedTopicId]);

  const todaySession = useMemo(
    () => buildTodaySessionQueue(state, selectedCourseId),
    [state, selectedCourseId]
  );

  const completedToday = useMemo(
    () => buildTodayCompletedSummary(state, selectedCourseId),
    [state, selectedCourseId]
  );

  const hasPendingToday = todaySession.allSessionCards.length > 0;
  const hasCompletedToday = completedToday.completedCards.length > 0;
  const usingCompletedPoolForExercises =
    flashcardMode === 'today' &&
    hasCompletedToday &&
    (!hasPendingToday || reviewCompletedToday);
  const usingCompletedPoolForFlashcards =
    flashcardMode === 'today' && hasCompletedToday && reviewCompletedToday;

  const todayTopicsSummary = useMemo(() => {
    const counts = new Map<
      string,
      { overdue: number; due: number; newCount: number; total: number }
    >();
    for (const c of todaySession.overdueCards) {
      const cur = counts.get(c.topicId) ?? { overdue: 0, due: 0, newCount: 0, total: 0 };
      cur.overdue += 1;
      cur.total += 1;
      counts.set(c.topicId, cur);
    }
    for (const c of todaySession.dueReviewCards) {
      const cur = counts.get(c.topicId) ?? { overdue: 0, due: 0, newCount: 0, total: 0 };
      cur.due += 1;
      cur.total += 1;
      counts.set(c.topicId, cur);
    }
    for (const c of todaySession.newToLearnCards) {
      const cur = counts.get(c.topicId) ?? { overdue: 0, due: 0, newCount: 0, total: 0 };
      cur.newCount += 1;
      cur.total += 1;
      counts.set(c.topicId, cur);
    }

    return Array.from(counts.entries())
      .map(([topicId, stats]) => ({
        topic: state.topics.find((t) => t.id === topicId),
        ...stats,
      }))
      .filter((item): item is { topic: Topic; overdue: number; due: number; newCount: number; total: number } =>
        Boolean(item.topic)
      );
  }, [todaySession, state.topics]);

  const activeStripTopics = useMemo(() => {
    if (usingCompletedPoolForExercises) {
      return completedToday.completedTopics.map((ct) => ({
        topic: ct.topic,
        total: ct.cards.length,
        overdue: 0,
        due: ct.cards.length,
        newCount: 0,
      }));
    }
    return todayTopicsSummary;
  }, [usingCompletedPoolForExercises, completedToday.completedTopics, todayTopicsSummary]);

  const activeTodayFilterId =
    todayTopicFilterId === 'all' ||
    activeStripTopics.some((t) => t.topic.id === todayTopicFilterId)
      ? todayTopicFilterId
      : 'all';

  const activeTodayCards = useMemo(() => {
    if (activeTodayFilterId === 'all') return todaySession.allSessionCards;
    return todaySession.allSessionCards.filter((c) => c.topicId === activeTodayFilterId);
  }, [todaySession.allSessionCards, activeTodayFilterId]);

  const activeCompletedTodayCards = useMemo(() => {
    if (activeTodayFilterId === 'all') return completedToday.completedCards;
    return completedToday.completedCards.filter((c) => c.topicId === activeTodayFilterId);
  }, [completedToday.completedCards, activeTodayFilterId]);

  const studyQueue = useMemo(() => {
    if (flashcardMode === 'today') {
      return usingCompletedPoolForFlashcards ? activeCompletedTodayCards : activeTodayCards;
    }
    const topicIds = new Set(scopedTopics.map((t) => t.id));
    if (studyScope === 'due') {
      if (selectedTopicId === 'all') {
        return getDueCards(state.cards).filter((c) => topicIds.has(c.topicId));
      }
      return getDueCards(state.cards, selectedTopicId);
    }
    return scopedAllCards;
  }, [
    flashcardMode,
    usingCompletedPoolForFlashcards,
    activeCompletedTodayCards,
    activeTodayCards,
    scopedTopics,
    studyScope,
    selectedTopicId,
    state.cards,
    scopedAllCards,
  ]);

  const exerciseDeck =
    flashcardMode === 'today'
      ? usingCompletedPoolForExercises
        ? activeCompletedTodayCards
        : activeTodayCards
      : scopedAllCards;
  const effectiveTopicId =
    flashcardMode === 'topic' ? selectedTopicId : activeTodayFilterId;
  const todayTopicIds = useMemo(
    () => activeStripTopics.map((item) => item.topic.id),
    [activeStripTopics]
  );
  const exerciseScopeKey = `${flashcardMode}|${
    usingCompletedPoolForExercises ? 'completed' : 'pending'
  }|${selectedCourseId}|${effectiveTopicId}`;

  const currentCard = studyQueue[cardCursor] ?? studyQueue[0] ?? null;
  const currentCardTopic = currentCard
    ? state.topics.find((t) => t.id === currentCard.topicId)
    : undefined;
  const activeTopicForSchedule =
    flashcardMode === 'topic' && selectedTopicId !== 'all'
      ? state.topics.find((t) => t.id === selectedTopicId)
      : flashcardMode === 'today' && activeTodayFilterId !== 'all'
        ? state.topics.find((t) => t.id === activeTodayFilterId)
        : currentCardTopic;

  const handleRate = useCallback(
    (quality: SrsQuality) => {
      if (!currentCard) return;
      const elapsedSec = Math.max(1, Math.round((Date.now() - cardShownAt) / 1000));
      reviewCard(currentCard.id, quality, elapsedSec);
      setCardShownAt(Date.now());
      setIsFlipped(false);
      if ((flashcardMode === 'topic' && studyScope === 'all') || usingCompletedPoolForFlashcards) {
        setCardCursor((prev) => (prev + 1 < studyQueue.length ? prev + 1 : 0));
      } else {
        setCardCursor(0);
      }
    },
    [
      currentCard,
      cardShownAt,
      reviewCard,
      flashcardMode,
      studyScope,
      usingCompletedPoolForFlashcards,
      studyQueue.length,
    ]
  );

  // Flashcard keyboard shortcuts (Space/Enter flip, 1-4 rate, A/S pronounce word, E example, Arrows navigate)
  useEffect(() => {
    if (!reviewFocusActive || reviewSubMode !== 'flashcard' || scheduleTopic) return;

    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName?.toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select' || target?.isContentEditable) {
        return;
      }

      if (!currentCard) return;

      if (e.code === 'Space' || e.key === 'Enter') {
        e.preventDefault();
        setIsFlipped((f) => !f);
        return;
      }

      if (isFlipped) {
        if (e.key === '1') {
          e.preventDefault();
          handleRate(1);
          return;
        }
        if (e.key === '2') {
          e.preventDefault();
          handleRate(3);
          return;
        }
        if (e.key === '3') {
          e.preventDefault();
          handleRate(4);
          return;
        }
        if (e.key === '4') {
          e.preventDefault();
          handleRate(5);
          return;
        }
      }

      const lower = e.key.toLowerCase();
      if (lower === 'a' || lower === 's') {
        e.preventDefault();
        speakText(currentCard.word, {
          lang: state.settings.ttsLang,
          rate: state.settings.ttsRate,
        });
        return;
      }

      if (lower === 'e' && currentCard.example) {
        e.preventDefault();
        speakText(currentCard.example, {
          lang: state.settings.ttsLang,
          rate: state.settings.ttsRate,
        });
        return;
      }

      if (e.key === 'ArrowRight' && studyQueue.length > 1) {
        e.preventDefault();
        setIsFlipped(false);
        setCardCursor((prev) => (prev + 1) % studyQueue.length);
        return;
      }

      if (e.key === 'ArrowLeft' && studyQueue.length > 1) {
        e.preventDefault();
        setIsFlipped(false);
        setCardCursor((prev) => (prev - 1 + studyQueue.length) % studyQueue.length);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    reviewFocusActive,
    reviewSubMode,
    scheduleTopic,
    currentCard,
    isFlipped,
    handleRate,
    state.settings.ttsLang,
    state.settings.ttsRate,
    studyQueue.length,
  ]);

  const jumpToFlashcardTopic = (topicId: string) => {
    setFlashcardMode('topic');
    setSelectedTopicId(topicId);
    setStudyScope('all');
    setCardCursor(0);
    setIsFlipped(false);
    setReviewSubMode('flashcard');
    setReviewFocusActive(true);
  };

  const launchMode = (modeId: Exclude<ReviewSubMode, 'schedule'>) => {
    setReviewSubMode(modeId);
    setReviewFocusActive(true);
    setCardCursor(0);
    setIsFlipped(false);
  };

  const scopeSummaryLabel = useMemo(() => {
    if (flashcardMode === 'today') {
      if (activeTodayFilterId !== 'all') {
        const t = state.topics.find((tp) => tp.id === activeTodayFilterId);
        return `Phiên hôm nay • ${t?.title ?? 'Chủ đề'} (${exerciseDeck.length} thẻ)`;
      }
      return `Phiên hôm nay (${exerciseDeck.length} thẻ)`;
    }
    if (selectedTopicId !== 'all') {
      const t = state.topics.find((tp) => tp.id === selectedTopicId);
      return `Chủ đề: ${t?.title ?? ''} (${scopedAllCards.length} thẻ)`;
    }
    return `Tất cả chủ đề (${scopedAllCards.length} thẻ)`;
  }, [
    flashcardMode,
    activeTodayFilterId,
    selectedTopicId,
    state.topics,
    exerciseDeck.length,
    scopedAllCards.length,
  ]);

  const activeModeMeta = REVIEW_MODES.find((m) => m.id === reviewSubMode);

  // =========================================================================
  // VIEW A: SẮP XẾP & LỊCH HỌC (chỉ mở từ nút "Sắp xếp & Lịch học")
  // =========================================================================
  if (reviewSubMode === 'schedule') {
    return (
      <FocusExpandBox
        title="Sắp xếp & Lịch học SRS"
        subtitle="Theo Ngày / Tuần / Tháng"
      >
        {({ expandButton }) => (
          <div className="stack-lg">
            <div className="focus-session-bar">
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => {
                  setReviewSubMode('flashcard');
                  setReviewFocusActive(false);
                }}
              >
                <ArrowLeft size={15} /> Quay lại Ôn thẻ
              </button>
              <strong>Sắp xếp &amp; Lịch học (Ngày / Tuần / Tháng)</strong>
              {expandButton}
            </div>

            <ReviewSchedulePlanner
              onStartTodayFlashcards={() => {
                setFlashcardMode('today');
                setReviewSubMode('flashcard');
                setReviewFocusActive(true);
                setCardCursor(0);
                setIsFlipped(false);
              }}
            />
          </div>
        )}
      </FocusExpandBox>
    );
  }

  // =========================================================================
  // VIEW B: CHẾ ĐỘ TẬP TRUNG — CHỈ HIỂN THỊ ĐÚNG 1 CHỨC NĂNG ĐANG HỌC
  // =========================================================================
  if (reviewFocusActive) {
    return (
      <FocusExpandBox
        title={activeModeMeta?.label ?? 'Ôn thẻ'}
        subtitle={scopeSummaryLabel}
      >
        {({ expandButton }) => (
          <div key={`focus-${reviewSubMode}`} className="stack-md view-enter">
            <div className="focus-session-bar">
              <div className="toolbar-group">
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => setReviewFocusActive(false)}
                >
                  <ArrowLeft size={15} /> Quay lại
                </button>
                <span className="pill pill-blue">{activeModeMeta?.label}</span>
                <span className="small-text muted-text">{scopeSummaryLabel}</span>
              </div>

              <div className="toolbar-group">
                {reviewSubMode === 'flashcard' && (
                  <>
                    <span className="small-text muted-text">
                      <Maximize2 size={13} style={{ display: 'inline', verticalAlign: '-2px' }} /> Kích
                      thước:
                    </span>
                    <div className="segmented" aria-label="Kích thước Flashcard">
                      <button
                        type="button"
                        className={flashcardSize === 'sm' ? 'active' : ''}
                        onClick={() => handleChangeFlashcardSize('sm')}
                      >
                        Nhỏ
                      </button>
                      <button
                        type="button"
                        className={flashcardSize === 'md' ? 'active' : ''}
                        onClick={() => handleChangeFlashcardSize('md')}
                      >
                        Vừa
                      </button>
                      <button
                        type="button"
                        className={flashcardSize === 'lg' ? 'active' : ''}
                        onClick={() => handleChangeFlashcardSize('lg')}
                      >
                        Lớn
                      </button>
                    </div>
                  </>
                )}
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() =>
                    openReviewSchedule({
                      tab: 'overall',
                      pillar: 'flashcard',
                      topicId: effectiveTopicId !== 'all' ? effectiveTopicId : undefined,
                      subMode: reviewSubMode,
                    })
                  }
                >
                  <CalendarClock size={14} /> Sắp xếp lịch
                </button>
                {expandButton}
              </div>
            </div>

        {reviewSubMode === 'flashcard' && (
          <div className={`flashcard-stage size-${flashcardSize}`}>
            <div className="study-scope-bar">
              {flashcardMode === 'topic' ? (
                <div className="segmented">
                  <button
                    className={studyScope === 'all' ? 'active' : ''}
                    onClick={() => {
                      setStudyScope('all');
                      setCardCursor(0);
                      setIsFlipped(false);
                    }}
                  >
                    Tất cả thẻ ({scopedAllCards.length})
                  </button>
                  <button
                    className={studyScope === 'due' ? 'active' : ''}
                    onClick={() => {
                      setStudyScope('due');
                      setCardCursor(0);
                      setIsFlipped(false);
                    }}
                  >
                    Đến hạn ôn
                  </button>
                </div>
              ) : usingCompletedPoolForFlashcards ? (
                <div className="toolbar-group">
                  <span className="pill pill-teal">
                    Đang ôn lại các topic đã học hôm nay ({activeCompletedTodayCards.length} thẻ)
                  </span>
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    onClick={() => {
                      setReviewCompletedToday(false);
                      setCardCursor(0);
                    }}
                  >
                    Thoát ôn lại
                  </button>
                </div>
              ) : (
                <span className="pill pill-soft">
                  Phiên hôm nay: {activeTodayCards.length} thẻ (
                  {
                    todaySession.overdueCards.filter(
                      (c) => activeTodayFilterId === 'all' || c.topicId === activeTodayFilterId
                    ).length
                  }{' '}
                  quá hạn •{' '}
                  {
                    todaySession.dueReviewCards.filter(
                      (c) => activeTodayFilterId === 'all' || c.topicId === activeTodayFilterId
                    ).length
                  }{' '}
                  đến hạn •{' '}
                  {
                    todaySession.newToLearnCards.filter(
                      (c) => activeTodayFilterId === 'all' || c.topicId === activeTodayFilterId
                    ).length
                  }{' '}
                  thẻ mới)
                </span>
              )}

              {currentCard && (
                <span className="muted-text small-text">
                  Thẻ {Math.min(cardCursor + 1, studyQueue.length)} / {studyQueue.length} • Lần
                  lặp: {currentCard.repetitions} • Hệ số dễ: {currentCard.easeFactor}
                </span>
              )}
            </div>

            {!currentCard ? (
              <div className="empty-box card">
                <Check size={36} className="accent-text-teal" />
                <h3>
                  {flashcardMode === 'today'
                    ? 'Bạn đã hoàn thành toàn bộ thẻ trong Phiên hôm nay!'
                    : 'Không có thẻ nào đến hạn ôn trong chủ đề này!'}
                </h3>
                <p className="muted-text">
                  {flashcardMode === 'today'
                    ? hasCompletedToday
                      ? 'Bạn có thể ôn lại các topic vừa học xong hôm nay, kéo thêm bài từ Sắp xếp & Lịch học, hoặc chuyển sang Theo chủ đề.'
                      : 'Bạn có thể mở Sắp xếp & Lịch học để kéo chủ đề từ hôm sau sang hôm nay, hoặc chuyển sang Theo chủ đề.'
                    : 'Flashcard đã ghi nhận lịch ôn SM-2 cho từng thẻ. Bạn có thể chuyển sang xem tất cả thẻ.'}
                </p>
                <div className="toolbar-group">
                  {flashcardMode === 'today' && hasCompletedToday && (
                    <button
                      className="btn btn-primary"
                      onClick={() => {
                        setReviewCompletedToday(true);
                        setCardCursor(0);
                        setIsFlipped(false);
                      }}
                    >
                      Ôn lại các topic đã học hôm nay ({activeCompletedTodayCards.length} thẻ)
                    </button>
                  )}
                  <button
                    className="btn btn-secondary"
                    onClick={() => {
                      setFlashcardMode('topic');
                      setStudyScope('all');
                      setCardCursor(0);
                    }}
                  >
                    Ôn Theo chủ đề (full thẻ)
                  </button>
                  <button
                    className="btn btn-secondary"
                    onClick={() => setReviewFocusActive(false)}
                  >
                    Chọn chế độ khác
                  </button>
                </div>
              </div>
            ) : (
              <div className="flashcard-wrapper">
                <div
                  className={`flashcard-box size-${flashcardSize} ${isFlipped ? 'is-flipped' : ''}`}
                  onClick={() => setIsFlipped((f) => !f)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === ' ' || e.key === 'Enter') {
                      e.preventDefault();
                      setIsFlipped((f) => !f);
                    }
                  }}
                >
                  <div className="flashcard-top-meta">
                    <div className="toolbar-group">
                      {currentCard.partOfSpeech && (
                        <span className="pill">{currentCard.partOfSpeech}</span>
                      )}
                      {currentCardTopic && (
                        <span className="pill pill-soft">{currentCardTopic.title}</span>
                      )}
                      {currentCardTopic?.srsSchedule?.enabled && (
                        <span className="pill pill-blue">
                          {TOPIC_PRIORITY_PRESETS[currentCardTopic.srsSchedule.priority].shortLabel}{' '}
                          ({currentCardTopic.srsSchedule.intervalMultiplier}x)
                        </span>
                      )}
                    </div>
                    <div className="toolbar-group">
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        onClick={(e) => {
                          e.stopPropagation();
                          openLibraryEditor({
                            subTab: 'cards',
                            topicId: currentCard.topicId,
                            editCardId: currentCard.id,
                          });
                        }}
                        title="Chỉnh sửa từ, nghĩa hoặc ví dụ của thẻ này"
                      >
                        <Pencil size={14} /> Sửa thẻ
                      </button>
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        onClick={(e) => {
                          e.stopPropagation();
                          speakText(currentCard.word, {
                            lang: state.settings.ttsLang,
                            rate: state.settings.ttsRate,
                          });
                        }}
                        title="Phím tắt: A hoặc S"
                      >
                        <Volume2 size={16} /> Nghe từ (A)
                      </button>
                    </div>
                  </div>

                  <div className="flashcard-word">{currentCard.word}</div>
                  {currentCard.phonetic && (
                    <div className="flashcard-phonetic">{currentCard.phonetic}</div>
                  )}

                  {!isFlipped ? (
                    <div className="flashcard-hint">
                      <Eye size={16} /> Nhấn thẻ hoặc bấm <code>Space</code> để lật xem nghĩa &amp;
                      ví dụ
                    </div>
                  ) : (
                    <div className="flashcard-back" onClick={(e) => e.stopPropagation()}>
                      {currentCard.meaning && (
                        <div className="flashcard-meaning">{currentCard.meaning}</div>
                      )}

                      {currentCard.definitionEn && (
                        <div className="flashcard-def-en">
                          <div className="flashcard-section-label">Definition (EN)</div>
                          <div className="example-en">
                            <span>{currentCard.definitionEn}</span>
                            <button
                              type="button"
                              className="icon-btn"
                              title="Nghe định nghĩa tiếng Anh"
                              onClick={() =>
                                speakText(currentCard.definitionEn ?? '', {
                                  lang: state.settings.ttsLang,
                                  rate: state.settings.ttsRate,
                                })
                              }
                            >
                              <Volume2 size={14} />
                            </button>
                          </div>
                        </div>
                      )}

                      {currentCard.example && (
                        <div className="example-box">
                          <div className="flashcard-section-label">Example Sentence</div>
                          <div className="example-en">
                            <span>“{currentCard.example}”</span>
                            <button
                              type="button"
                              className="icon-btn"
                              title="Nghe câu ví dụ (Phím E)"
                              onClick={() =>
                                speakText(currentCard.example, {
                                  lang: state.settings.ttsLang,
                                  rate: state.settings.ttsRate,
                                })
                              }
                            >
                              <Volume2 size={15} />
                            </button>
                          </div>
                          {currentCard.exampleTranslation && (
                            <div className="muted-text small-text">
                              {currentCard.exampleTranslation}
                            </div>
                          )}
                        </div>
                      )}

                      {currentCard.collocations.length > 0 && (
                        <div className="flashcard-tag-group">
                          <span className="flashcard-section-label">Collocations:</span>
                          <div className="collocation-row">
                            {currentCard.collocations.map((col) => (
                              <span key={col} className="pill pill-soft">
                                {col}
                              </span>
                            ))}
                          </div>
                        </div>
                      )}

                      {currentCard.synonyms && currentCard.synonyms.length > 0 && (
                        <div className="flashcard-tag-group">
                          <span className="flashcard-section-label">Synonyms:</span>
                          <div className="collocation-row">
                            {currentCard.synonyms.map((syn) => (
                              <span key={syn} className="pill pill-blue">
                                {syn}
                              </span>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {isFlipped ? (
                  <div className="srs-rating-grid">
                    <button className="srs-btn srs-again" onClick={() => handleRate(1)}>
                      <strong>[1] Quên</strong>
                      <span>
                        {formatIntervalLabel(currentCard, 1, currentCardTopic?.srsSchedule)}
                      </span>
                    </button>
                    <button className="srs-btn srs-hard" onClick={() => handleRate(3)}>
                      <strong>[2] Khó</strong>
                      <span>
                        {formatIntervalLabel(currentCard, 3, currentCardTopic?.srsSchedule)}
                      </span>
                    </button>
                    <button className="srs-btn srs-good" onClick={() => handleRate(4)}>
                      <strong>[3] Nhớ</strong>
                      <span>
                        {formatIntervalLabel(currentCard, 4, currentCardTopic?.srsSchedule)}
                      </span>
                    </button>
                    <button className="srs-btn srs-easy" onClick={() => handleRate(5)}>
                      <strong>[4] Quá dễ</strong>
                      <span>
                        {formatIntervalLabel(currentCard, 5, currentCardTopic?.srsSchedule)}
                      </span>
                    </button>
                  </div>
                ) : (
                  <div className="center-row">
                    <button className="btn btn-primary" onClick={() => setIsFlipped(true)}>
                      <RotateCw size={16} /> Lật thẻ (Space)
                    </button>
                  </div>
                )}

                <div className="flashcard-shortcut-legend small-text muted-text">
                  <Keyboard size={13} style={{ display: 'inline', verticalAlign: '-2px' }} /> Phím
                  tắt: <code>Space</code>/<code>Enter</code> Lật thẻ • <code>1–4</code> Chấm nhớ •{' '}
                  <code>A</code> Nghe từ • <code>E</code> Nghe ví dụ • <code>←</code>/<code>→</code>{' '}
                  Chuyển thẻ
                </div>
              </div>
            )}
          </div>
        )}

        {reviewSubMode === 'combined' && (
          <CombinedReviewMode
            key={`combined-${exerciseScopeKey}`}
            cards={exerciseDeck}
            allPoolCards={scopedAllCards}
            selectedTopicId={effectiveTopicId}
            todayTopicIds={todayTopicIds}
            scopeKey={exerciseScopeKey}
            isTodayMode={flashcardMode === 'today'}
            onOpenFlashcardForCard={jumpToFlashcardTopic}
          />
        )}

        {reviewSubMode === 'speaking' && (
          <SpeakingMode
            key={`speaking-${exerciseScopeKey}`}
            topicId={effectiveTopicId}
            cardsOverride={exerciseDeck}
            isTodayMode={flashcardMode === 'today'}
          />
        )}

        {reviewSubMode === 'ielts-dialogue' && (
          <IeltsDialogueReviewMode
            key={`ielts-${exerciseScopeKey}`}
            cards={exerciseDeck}
            selectedTopicId={effectiveTopicId}
            isTodayMode={flashcardMode === 'today'}
            todayTopicIds={todayTopicIds}
            onOpenFlashcardForCard={jumpToFlashcardTopic}
          />
        )}

        {reviewSubMode === 'grammar' && (
          <GrammarReviewMode
            key={`grammar-${exerciseScopeKey}`}
            cards={exerciseDeck}
            allPoolCards={scopedAllCards}
            scopeKey={exerciseScopeKey}
            isTodayMode={flashcardMode === 'today'}
            todayTopicIds={todayTopicIds}
            onOpenFlashcardForCard={jumpToFlashcardTopic}
          />
        )}

        {reviewSubMode === 'reading-cloze' && (
          <ReadingClozeReviewMode
            key={`reading-${exerciseScopeKey}`}
            cards={exerciseDeck}
            selectedTopicId={effectiveTopicId}
            isTodayMode={flashcardMode === 'today'}
            todayTopicIds={todayTopicIds}
            onOpenFlashcardForCard={jumpToFlashcardTopic}
          />
        )}

        {reviewSubMode === 'test' && (
          <TestQuizReviewMode
            key={`test-${exerciseScopeKey}`}
            cards={exerciseDeck}
            allPoolCards={scopedAllCards}
            scopeKey={exerciseScopeKey}
            isTodayMode={flashcardMode === 'today'}
            onOpenFlashcardForCard={jumpToFlashcardTopic}
          />
        )}

        {reviewSubMode === 'dictation' && (
          <DictationReviewMode
            key={`dictation-${exerciseScopeKey}`}
            cards={exerciseDeck}
            scopeKey={exerciseScopeKey}
            isTodayMode={flashcardMode === 'today'}
            onOpenFlashcardForCard={jumpToFlashcardTopic}
          />
        )}
          </div>
        )}
      </FocusExpandBox>
    );
  }

  // =========================================================================
  // VIEW C: MÀN HÌNH CHỌN PHẠM VI & CHỌN CHỨC NĂNG ÔN THẺ (HUB)
  // =========================================================================
  return (
    <FocusExpandBox
      title="Ôn thẻ & Chọn chế độ luyện tập"
      subtitle={scopeSummaryLabel}
    >
      {({ expandButton }) => (
        <div key={`hub-${flashcardMode}`} className="stack-lg view-enter">
      {/* Top Deck & Topic Selector */}
      <div className="toolbar-row">
        <div className="toolbar-group">
          <div className="segmented">
            <button
              className={flashcardMode === 'today' ? 'active' : ''}
              onClick={() => {
                setFlashcardMode('today');
                setCardCursor(0);
                setIsFlipped(false);
              }}
            >
              <Layers size={15} /> Phiên hôm nay ({todaySession.allSessionCards.length})
            </button>
            <button
              className={flashcardMode === 'topic' ? 'active' : ''}
              onClick={() => {
                setFlashcardMode('topic');
                setCardCursor(0);
                setIsFlipped(false);
              }}
            >
              Theo chủ đề
            </button>
          </div>

          {flashcardMode === 'topic' && (
            <div className="select-wrap">
              <ListFilter size={15} />
              <select
                value={selectedTopicId}
                onChange={(e) => {
                  setSelectedTopicId(e.target.value);
                  setCardCursor(0);
                  setIsFlipped(false);
                }}
              >
                <option value="all">Tất cả chủ đề</option>
                {scopedTopics.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.title}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        <div className="toolbar-group">
          <button
            className="btn btn-primary btn-sm"
            onClick={() => {
              setReviewFocusActive(false);
              setReviewSubMode('schedule');
            }}
          >
            <CalendarRange size={15} /> Sắp xếp &amp; Lịch học
          </button>
          {activeTopicForSchedule && (
            <button
              className="btn btn-secondary btn-sm"
              onClick={() => setScheduleTopic(activeTopicForSchedule)}
            >
              <CalendarClock size={15} /> Chỉnh lịch SRS
            </button>
          )}
          <button
            className="btn btn-secondary btn-sm"
            onClick={() =>
              openLibraryEditor({
                subTab: 'cards',
                topicId: selectedTopicId !== 'all' ? selectedTopicId : undefined,
                openNewCard: true,
              })
            }
          >
            Thêm / Chỉnh sửa thẻ
          </button>
          {expandButton}
        </div>
      </div>

      {/* Today's Topics Filter Bar (pending Today topics, or Completed-Today topics to review again) */}
      {flashcardMode === 'today' && (
        <div className="today-topics-strip">
          <span className="small-text muted-text" style={{ fontWeight: 700 }}>
            {usingCompletedPoolForExercises
              ? !hasPendingToday
                ? 'Đã xong phiên hôm nay — Ôn lại topic đã học:'
                : 'Đang xem lại các topic đã học hôm nay:'
              : 'Topic cần học & ôn hôm nay:'}
          </span>
          {activeStripTopics.length === 0 ? (
            <span className="small-text muted-text">
              Không còn thẻ nào trong phiên hôm nay.{' '}
              <button
                type="button"
                className="link-btn"
                onClick={() => setReviewSubMode('schedule')}
              >
                Mở Sắp xếp &amp; Lịch học kéo bài về hôm nay
              </button>{' '}
              hoặc{' '}
              <button
                type="button"
                className="link-btn"
                onClick={() => {
                  setFlashcardMode('topic');
                  setStudyScope('all');
                }}
              >
                ôn Theo chủ đề (full thẻ)
              </button>
              .
            </span>
          ) : (
            <div className="today-topic-chips" style={{ flex: 1 }}>
              <button
                type="button"
                className={`today-topic-chip ${activeTodayFilterId === 'all' ? 'active' : ''}`}
                onClick={() => {
                  setTodayTopicFilterId('all');
                  setCardCursor(0);
                  setIsFlipped(false);
                }}
              >
                {usingCompletedPoolForExercises
                  ? `Tất cả đã học (${completedToday.completedCards.length})`
                  : `Tất cả hôm nay (${todaySession.allSessionCards.length})`}
              </button>
              {activeStripTopics.map((item) => (
                <button
                  key={item.topic.id}
                  type="button"
                  className={`today-topic-chip ${
                    activeTodayFilterId === item.topic.id ? 'active' : ''
                  }`}
                  title={
                    usingCompletedPoolForExercises
                      ? `${item.total} thẻ thuộc topic đã học hôm nay`
                      : `Quá hạn: ${item.overdue} • Ôn SRS: ${item.due} • Thẻ mới: ${item.newCount}`
                  }
                  onClick={() => {
                    setTodayTopicFilterId(item.topic.id);
                    setCardCursor(0);
                    setIsFlipped(false);
                  }}
                >
                  <span
                    className="topic-dot"
                    style={{ backgroundColor: item.topic.color }}
                  />
                  <span className="today-chip-title">{item.topic.title}</span>
                  <span className="today-chip-count">{item.total}</span>
                </button>
              ))}
            </div>
          )}

          {hasPendingToday && hasCompletedToday && (
            <button
              type="button"
              className={`btn btn-sm ${reviewCompletedToday ? 'btn-primary' : 'btn-ghost'}`}
              onClick={() => {
                setReviewCompletedToday((v) => !v);
                setCardCursor(0);
                setIsFlipped(false);
              }}
            >
              {reviewCompletedToday
                ? '← Quay lại thẻ cần ôn'
                : `Ôn lại đã học (${completedToday.completedCards.length})`}
            </button>
          )}
        </div>
      )}

      {/* Distraction-free Mode Launcher Grid */}
      <div className="stack-sm">
        <div className="toolbar-row">
          <div>
            <h3>Chọn chế độ luyện tập ({scopeSummaryLabel})</h3>
            <p className="small-text muted-text">
              Nhấn vào bất kỳ chế độ nào bên dưới để mở màn hình tập trung hoàn toàn, không xao
              lãng.
            </p>
          </div>
        </div>

        <div className="review-mode-grid">
          {REVIEW_MODES.map((m) => (
            <button
              key={m.id}
              type="button"
              className="review-mode-card"
              onClick={() => launchMode(m.id)}
            >
              <div className="toolbar-row" style={{ width: '100%' }}>
                <span className="review-mode-icon">{m.icon}</span>
                <ArrowRight size={15} className="muted-text" />
              </div>
              <strong>{m.label}</strong>
              <span className="small-text muted-text">{m.desc}</span>
            </button>
          ))}
        </div>
      </div>

      {scheduleTopic && (
        <TopicSrsScheduleModal
          topic={scheduleTopic}
          onClose={() => setScheduleTopic(null)}
        />
      )}
        </div>
      )}
    </FocusExpandBox>
  );
};
