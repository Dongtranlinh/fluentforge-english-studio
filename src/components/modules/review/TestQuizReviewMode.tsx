import React, { useMemo, useState } from 'react';
import { CheckCircle2, Layers, RotateCcw, Trophy, Volume2, XCircle } from 'lucide-react';
import { useApp } from '../../../context/AppContext';
import { getCardPrimaryMeaning } from '../../../lib/srs';
import { speakText } from '../../../lib/speech';
import { VocabCard } from '../../../types';
import { GameMode } from '../practice/GameMode';

interface TestQuizReviewModeProps {
  cards: VocabCard[];
  allPoolCards: VocabCard[];
  scopeKey?: string;
  isTodayMode?: boolean;
  onOpenFlashcardForCard: (topicId: string) => void;
}

export const TestQuizReviewMode: React.FC<TestQuizReviewModeProps> = ({
  cards,
  allPoolCards,
  scopeKey,
  isTodayMode = false,
  onOpenFlashcardForCard,
}) => {
  const { state, reviewCard, logPractice } = useApp();
  const [testTab, setTestTab] = useState<'test' | 'match'>('test');
  const [questionLimit, setQuestionLimit] = useState<number>(5);
  const [picks, setPicks] = useState<Record<string, string>>({});
  const [submitted, setSubmitted] = useState(false);
  const [startedAt, setStartedAt] = useState(() => Date.now());
  const [retakeSeed, setRetakeSeed] = useState(0);

  // Snapshot deck & distractor pool on mount so calling reviewCard on submit
  // never mutates or swaps the test questions while viewing results.
  const [lockedDeck] = useState<VocabCard[]>(() => cards);
  const [lockedDistractorPool] = useState<VocabCard[]>(() =>
    allPoolCards.length >= 4 ? allPoolCards : state.cards
  );

  const quizItems = useMemo(() => {
    const source = lockedDeck.slice(0, questionLimit);

    return source.map((card, idx) => {
      const othersPool = lockedDistractorPool.filter((o) => o.id !== card.id);
      const others: VocabCard[] = [];
      for (let k = 0; k < Math.min(3, othersPool.length); k += 1) {
        others.push(othersPool[(idx * 3 + retakeSeed + k) % othersPool.length]);
      }
      const options = [card, ...others].sort((a, b) =>
        getCardPrimaryMeaning(a).localeCompare(getCardPrimaryMeaning(b))
      );
      const kind: 'meaning' | 'listen' = idx % 3 === 2 ? 'listen' : 'meaning';
      return { card, options, kind };
    });
  }, [lockedDeck, lockedDistractorPool, questionLimit, retakeSeed]);

  if (lockedDeck.length < 2) {
    return (
      <div className="card empty-box">
        <p className="muted-text">
          {isTodayMode
            ? 'Phiên hôm nay cần ít nhất 2 thẻ để tạo bài Test trắc nghiệm.'
            : 'Cần ít nhất 2 thẻ trong bộ đang ôn để tạo bài Test trắc nghiệm.'}
        </p>
      </div>
    );
  }

  const handleSubmitTest = () => {
    if (submitted) return;
    setSubmitted(true);
    const totalSec = Math.max(5, Math.round((Date.now() - startedAt) / 1000));
    const perCardSec = Math.max(3, Math.round(totalSec / Math.max(quizItems.length, 1)));

    let correctCount = 0;
    for (const item of quizItems) {
      const chosenId = picks[item.card.id];
      const ok = chosenId === item.card.id;
      if (ok) correctCount += 1;

      reviewCard(item.card.id, ok ? 4 : 1, perCardSec);
      if (!ok) {
        const chosenCard = item.options.find((o) => o.id === chosenId);
        logPractice('game', 1, item.card.topicId, 0, {
          cardId: item.card.id,
          isCorrect: false,
          durationSec: perCardSec,
          mistake: {
            target: `${item.card.word} (${getCardPrimaryMeaning(item.card)})`,
            attempt: chosenCard ? getCardPrimaryMeaning(chosenCard) : '(chưa chọn)',
            reason: 'Bài Test trắc nghiệm Ôn thẻ',
            cardId: item.card.id,
            topicId: item.card.topicId,
          },
        });
      }
    }

    const scorePct = Math.round((correctCount / quizItems.length) * 100);
    logPractice('game', quizItems.length, quizItems[0]?.card.topicId, scorePct, {
      isCorrect: scorePct >= 80,
      durationSec: totalSec,
    });
  };

  const handleRetake = () => {
    setPicks({});
    setSubmitted(false);
    setStartedAt(Date.now());
    setRetakeSeed((s) => s + 1);
  };

  const correctTotal = quizItems.filter((q) => picks[q.card.id] === q.card.id).length;

  return (
    <div className="stack-md">
      <div className="toolbar-row">
        <div className="segmented">
          <button className={testTab === 'test' ? 'active' : ''} onClick={() => setTestTab('test')}>
            Bài Test trắc nghiệm
          </button>
          <button
            className={testTab === 'match' ? 'active' : ''}
            onClick={() => setTestTab('match')}
          >
            Game Ghép cặp &amp; Phản xạ
          </button>
        </div>
      </div>

      {testTab === 'match' ? (
        <GameMode
          topicId={lockedDeck[0]?.topicId ?? 'all'}
          cardsOverride={lockedDeck}
          distractorPool={lockedDistractorPool}
          scopeKey={scopeKey}
          isTodayMode={isTodayMode}
        />
      ) : (
        <div className="card stack-md">
      <div className="card-header">
        <div>
          <h3>Bài Test trắc nghiệm tổng hợp</h3>
          <p className="muted-text small-text">
            Kiểm tra toàn bộ câu rồi nộp bài — kết quả cập nhật thẳng vào lịch SRS từng thẻ
          </p>
        </div>

        <div className="segmented">
          {[5, 10, lockedDeck.length]
            .filter((v, i, arr) => v <= lockedDeck.length && arr.indexOf(v) === i)
            .map((n) => (
            <button
              key={n}
              className={questionLimit === n ? 'active' : ''}
              onClick={() => {
                setQuestionLimit(n);
                setPicks({});
                setSubmitted(false);
              }}
            >
              {n === lockedDeck.length ? `Tất cả (${lockedDeck.length})` : `${n} câu`}
            </button>
          ))}
        </div>
      </div>

      {submitted && (
        <div
          className={`feedback-box ${
            correctTotal / quizItems.length >= 0.8 ? 'is-success' : 'is-warning'
          }`}
        >
          <Trophy size={18} />
          <div style={{ flex: 1 }}>
            <strong>
              Kết quả: {correctTotal}/{quizItems.length} câu đúng (
              {Math.round((correctTotal / quizItems.length) * 100)}%)
            </strong>{' '}
            — Các câu sai đã được đặt lại lịch ôn SM-2 để nhắc lại sớm.
          </div>
          <button className="btn btn-secondary btn-sm" onClick={handleRetake}>
            <RotateCcw size={14} /> Làm lại
          </button>
        </div>
      )}

      <div className="stack-md">
        {quizItems.map((item, idx) => {
          const chosenId = picks[item.card.id];
          const isCorrect = chosenId === item.card.id;

          return (
            <div key={item.card.id} className="quiz-card">
              <div className="toolbar-row">
                <strong>
                  Câu {idx + 1}:{' '}
                  {item.kind === 'listen'
                    ? 'Nghe phát âm và chọn nghĩa đúng'
                    : `Nghĩa của "${item.card.word}"${item.card.partOfSpeech ? ` (${item.card.partOfSpeech})` : ''} là gì?`}
                </strong>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() =>
                    speakText(item.card.word, {
                      lang: state.settings.ttsLang,
                      rate: state.settings.ttsRate,
                    })
                  }
                >
                  <Volume2 size={14} /> Nghe
                </button>
              </div>

              <div className="quiz-options">
                {item.options.map((opt) => {
                  let cls = 'quiz-opt';
                  if (submitted) {
                    if (opt.id === item.card.id) cls += ' is-correct';
                    else if (opt.id === chosenId) cls += ' is-wrong';
                  } else if (opt.id === chosenId) {
                    cls += ' is-selected-opt';
                  }
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      disabled={submitted}
                      className={cls}
                      onClick={() =>
                        setPicks((prev) => ({ ...prev, [item.card.id]: opt.id }))
                      }
                    >
                      {getCardPrimaryMeaning(opt)}
                    </button>
                  );
                })}
              </div>

              {submitted && !isCorrect && (
                <div className="toolbar-row">
                  <span className="small-text error-text">
                    <XCircle size={14} style={{ verticalAlign: '-2px' }} /> Đáp án đúng:{' '}
                    <strong>{item.card.word}</strong> — {getCardPrimaryMeaning(item.card)}
                  </span>
                  <button
                    className="btn btn-ghost btn-sm"
                    onClick={() => onOpenFlashcardForCard(item.card.topicId)}
                  >
                    <Layers size={13} /> Ôn lại Flashcard
                  </button>
                </div>
              )}
              {submitted && isCorrect && (
                <span className="small-text accent-text-teal">
                  <CheckCircle2 size={14} style={{ verticalAlign: '-2px' }} /> Chính xác
                </span>
              )}
            </div>
          );
        })}
      </div>

      {!submitted && (
        <div className="center-row">
          <button
            className="btn btn-primary"
            disabled={Object.keys(picks).length === 0}
            onClick={handleSubmitTest}
          >
            Nộp bài Test ({Object.keys(picks).length}/{quizItems.length} câu đã chọn)
          </button>
        </div>
      )}
        </div>
      )}
    </div>
  );
};
