import React, { useMemo, useState } from 'react';
import {
  BookOpen,
  Check,
  CheckSquare,
  Eye,
  Headphones,
  Layers,
  ListFilter,
  MessageSquare,
  Mic,
  PenTool,
  RotateCw,
  Shuffle,
  Volume2,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { buildTodaySessionQueue } from '../../lib/analytics';
import { formatIntervalLabel, getDueCards } from '../../lib/srs';
import { speakText } from '../../lib/speech';
import { ReviewSubMode, SrsQuality } from '../../types';
import { CombinedReviewMode } from './review/CombinedReviewMode';
import { IeltsDialogueReviewMode } from './review/IeltsDialogueReviewMode';
import { GrammarReviewMode } from './review/GrammarReviewMode';
import { ReadingClozeReviewMode } from './review/ReadingClozeReviewMode';
import { TestQuizReviewMode } from './review/TestQuizReviewMode';
import { DictationReviewMode } from './review/DictationReviewMode';
import { SpeakingMode } from './practice/SpeakingMode';

const REVIEW_MODES: { id: ReviewSubMode; label: string; icon: React.ReactNode }[] = [
  { id: 'flashcard', label: 'Flashcard (SRS)', icon: <Layers size={15} /> },
  { id: 'combined', label: 'Kết hợp', icon: <Shuffle size={15} /> },
  { id: 'speaking', label: 'Speaking', icon: <Mic size={15} /> },
  { id: 'ielts-dialogue', label: 'Hội thoại', icon: <MessageSquare size={15} /> },
  { id: 'grammar', label: 'Ngữ pháp', icon: <PenTool size={15} /> },
  { id: 'reading-cloze', label: 'Đọc hiểu', icon: <BookOpen size={15} /> },
  { id: 'test', label: 'Test / Game', icon: <CheckSquare size={15} /> },
  { id: 'dictation', label: 'Nghe Chép', icon: <Headphones size={15} /> },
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
    reviewCard,
    setActiveTab,
  } = useApp();

  const [studyScope, setStudyScope] = useState<'due' | 'all'>('due');
  const [isFlipped, setIsFlipped] = useState(false);
  const [cardCursor, setCardCursor] = useState(0);
  const [cardShownAt, setCardShownAt] = useState(() => Date.now());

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

  const studyQueue = useMemo(() => {
    if (flashcardMode === 'today') {
      return todaySession.allSessionCards;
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
    todaySession.allSessionCards,
    scopedTopics,
    studyScope,
    selectedTopicId,
    state.cards,
    scopedAllCards,
  ]);

  // Connected pool for the 6 extra review modes (uses active SRS queue, or falls back to scoped cards if queue finished)
  const connectedDeck = studyQueue.length > 0 ? studyQueue : scopedAllCards;
  const effectiveTopicId = flashcardMode === 'topic' ? selectedTopicId : 'all';

  const currentCard = studyQueue[cardCursor] ?? studyQueue[0] ?? null;
  const currentCardTopic = currentCard
    ? state.topics.find((t) => t.id === currentCard.topicId)
    : undefined;

  const handleRate = (quality: SrsQuality) => {
    if (!currentCard) return;
    const elapsedSec = Math.max(1, Math.round((Date.now() - cardShownAt) / 1000));
    reviewCard(currentCard.id, quality, elapsedSec);
    setCardShownAt(Date.now());
    setIsFlipped(false);
    if (flashcardMode === 'topic' && studyScope === 'all') {
      setCardCursor((prev) => (prev + 1 < studyQueue.length ? prev + 1 : 0));
    } else {
      setCardCursor(0);
    }
  };

  const jumpToFlashcardTopic = (topicId: string) => {
    setFlashcardMode('topic');
    setSelectedTopicId(topicId);
    setStudyScope('all');
    setCardCursor(0);
    setIsFlipped(false);
    setReviewSubMode('flashcard');
  };

  return (
    <div className="stack-lg">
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

        <button className="btn btn-secondary btn-sm" onClick={() => setActiveTab('library')}>
          Mở Thư viện thêm thẻ
        </button>
      </div>

      {/* 8 Connected Study Modes (Flashcard core + diverse practice modes) */}
      <div className="subtab-strip" role="tablist" aria-label="Chế độ ôn thẻ">
        {REVIEW_MODES.map((m) => (
          <button
            key={m.id}
            className={`subtab-btn ${reviewSubMode === m.id ? 'active' : ''}`}
            onClick={() => setReviewSubMode(m.id)}
          >
            {m.icon}
            <span>{m.label}</span>
          </button>
        ))}
      </div>

      {reviewSubMode === 'flashcard' && (
        <div className="flashcard-stage">
          <div className="study-scope-bar">
            {flashcardMode === 'topic' ? (
              <div className="segmented">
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
                <button
                  className={studyScope === 'all' ? 'active' : ''}
                  onClick={() => {
                    setStudyScope('all');
                    setCardCursor(0);
                    setIsFlipped(false);
                  }}
                >
                  Tất cả thẻ
                </button>
              </div>
            ) : (
              <span className="pill pill-soft">
                Gồm {todaySession.overdueCards.length} quá hạn • {todaySession.dueReviewCards.length}{' '}
                đến hạn • {todaySession.newToLearnCards.length} thẻ mới
              </span>
            )}

            {currentCard && (
              <span className="muted-text small-text">
                Thẻ {Math.min(cardCursor + 1, studyQueue.length)} / {studyQueue.length} • Lần lặp:{' '}
                {currentCard.repetitions} • Hệ số dễ: {currentCard.easeFactor}
              </span>
            )}
          </div>

          {!currentCard ? (
            <div className="empty-box card">
              <Check size={36} className="accent-text-teal" />
              <h3>Bạn đã hoàn thành toàn bộ thẻ Flashcard đến hạn!</h3>
              <p className="muted-text">
                Flashcard đã ghi nhận lịch ôn SM-2 cho từng thẻ. Bạn có thể luyện thêm qua các chế
                độ <strong>Kết hợp</strong>, <strong>Hội thoại IELTS</strong>,{' '}
                <strong>Đọc hiểu</strong> hoặc <strong>Test</strong> ngay ở thanh trên.
              </p>
              <div className="toolbar-group">
                <button
                  className="btn btn-secondary"
                  onClick={() => {
                    setFlashcardMode('topic');
                    setStudyScope('all');
                    setCardCursor(0);
                  }}
                >
                  Ôn tự do tất cả thẻ
                </button>
                <button className="btn btn-primary" onClick={() => setReviewSubMode('combined')}>
                  Chuyển sang Kết hợp
                </button>
              </div>
            </div>
          ) : (
            <div className="flashcard-wrapper">
              <div
                className={`flashcard-box ${isFlipped ? 'is-flipped' : ''}`}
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
                    <span className="pill">{currentCard.partOfSpeech}</span>
                    {currentCardTopic && (
                      <span className="pill pill-soft">{currentCardTopic.title}</span>
                    )}
                  </div>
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
                  >
                    <Volume2 size={16} /> Nghe phát âm
                  </button>
                </div>

                <div className="flashcard-word">{currentCard.word}</div>
                {currentCard.phonetic && (
                  <div className="flashcard-phonetic">{currentCard.phonetic}</div>
                )}

                {!isFlipped ? (
                  <div className="flashcard-hint">
                    <Eye size={16} /> Nhấn để lật xem nghĩa, cụm từ &amp; ví dụ
                  </div>
                ) : (
                  <div className="flashcard-back" onClick={(e) => e.stopPropagation()}>
                    <div className="flashcard-meaning">{currentCard.meaning}</div>

                    {currentCard.collocations.length > 0 && (
                      <div className="collocation-row">
                        {currentCard.collocations.map((col) => (
                          <span key={col} className="pill pill-soft">
                            {col}
                          </span>
                        ))}
                      </div>
                    )}

                    {currentCard.example && (
                      <div className="example-box">
                        <div className="example-en">
                          <span>“{currentCard.example}”</span>
                          <button
                            type="button"
                            className="icon-btn"
                            title="Nghe câu ví dụ"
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
                  </div>
                )}
              </div>

              {isFlipped ? (
                <div className="srs-rating-grid">
                  <button className="srs-btn srs-again" onClick={() => handleRate(1)}>
                    <strong>Quên</strong>
                    <span>{formatIntervalLabel(currentCard, 1)}</span>
                  </button>
                  <button className="srs-btn srs-hard" onClick={() => handleRate(3)}>
                    <strong>Khó</strong>
                    <span>{formatIntervalLabel(currentCard, 3)}</span>
                  </button>
                  <button className="srs-btn srs-good" onClick={() => handleRate(4)}>
                    <strong>Nhớ</strong>
                    <span>{formatIntervalLabel(currentCard, 4)}</span>
                  </button>
                  <button className="srs-btn srs-easy" onClick={() => handleRate(5)}>
                    <strong>Quá dễ</strong>
                    <span>{formatIntervalLabel(currentCard, 5)}</span>
                  </button>
                </div>
              ) : (
                <div className="center-row">
                  <button className="btn btn-primary" onClick={() => setIsFlipped(true)}>
                    <RotateCw size={16} /> Lật thẻ
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {reviewSubMode === 'combined' && (
        <CombinedReviewMode
          cards={connectedDeck}
          allPoolCards={scopedAllCards}
          onOpenFlashcardForCard={jumpToFlashcardTopic}
        />
      )}

      {reviewSubMode === 'speaking' && <SpeakingMode topicId={effectiveTopicId} />}

      {reviewSubMode === 'ielts-dialogue' && (
        <IeltsDialogueReviewMode
          cards={connectedDeck}
          selectedTopicId={effectiveTopicId}
          onOpenFlashcardForCard={jumpToFlashcardTopic}
        />
      )}

      {reviewSubMode === 'grammar' && (
        <GrammarReviewMode
          cards={connectedDeck}
          allPoolCards={scopedAllCards}
          onOpenFlashcardForCard={jumpToFlashcardTopic}
        />
      )}

      {reviewSubMode === 'reading-cloze' && (
        <ReadingClozeReviewMode
          cards={connectedDeck}
          selectedTopicId={effectiveTopicId}
          onOpenFlashcardForCard={jumpToFlashcardTopic}
        />
      )}

      {reviewSubMode === 'test' && (
        <TestQuizReviewMode
          cards={connectedDeck}
          allPoolCards={scopedAllCards}
          onOpenFlashcardForCard={jumpToFlashcardTopic}
        />
      )}

      {reviewSubMode === 'dictation' && (
        <DictationReviewMode
          cards={connectedDeck}
          onOpenFlashcardForCard={jumpToFlashcardTopic}
        />
      )}
    </div>
  );
};
