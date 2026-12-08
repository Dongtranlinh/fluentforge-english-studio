import React, { useMemo, useState } from 'react';
import { Gamepad2, RotateCcw, Trophy, Volume2 } from 'lucide-react';
import { useApp } from '../../../context/AppContext';
import { getCardPrimaryMeaning } from '../../../lib/srs';
import { speakText } from '../../../lib/speech';
import { VocabCard } from '../../../types';

interface GameModeProps {
  topicId: string;
  cardsOverride?: VocabCard[];
  distractorPool?: VocabCard[];
  scopeKey?: string;
  isTodayMode?: boolean;
}

export const GameMode: React.FC<GameModeProps> = ({
  topicId,
  cardsOverride,
  distractorPool,
  isTodayMode = false,
}) => {
  const { state, reviewCard, logPractice } = useApp();

  // Lock pool on mount so calling reviewCard on answer never scrambles or replaces active questions
  const [pool] = useState<VocabCard[]>(() => {
    if (cardsOverride) return cardsOverride;
    const scoped = state.cards.filter((c) => topicId === 'all' || c.topicId === topicId);
    return scoped.length >= 4 ? scoped : state.cards;
  });

  const [fallbackDistractors] = useState<VocabCard[]>(() => {
    if (distractorPool && distractorPool.length >= 4) return distractorPool;
    return state.cards;
  });

  const [gameType, setGameType] = useState<'quiz' | 'match'>('quiz');
  const [round, setRound] = useState(0);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [pickedId, setPickedId] = useState<string | null>(null);

  // Match game state
  const [selectedWordId, setSelectedWordId] = useState<string | null>(null);
  const [matchedIds, setMatchedIds] = useState<string[]>([]);
  const [wrongFlash, setWrongFlash] = useState(false);

  const quizQuestion = useMemo(() => {
    if (pool.length === 0) return null;
    const target = pool[round % pool.length];
    const distractorSource = pool.length >= 4 ? pool : fallbackDistractors;
    const othersPool = distractorSource.filter((c) => c.id !== target.id);
    const others: VocabCard[] = [];
    for (let k = 0; k < Math.min(3, othersPool.length); k += 1) {
      others.push(othersPool[(round * 3 + k) % othersPool.length]);
    }
    const options = [target, ...others].sort((a, b) => a.word.localeCompare(b.word));
    return { target, options };
  }, [pool, fallbackDistractors, round]);

  const matchSet = useMemo(() => {
    const slice = pool.slice(0, 6);
    const words = [...slice].sort((a, b) => a.word.localeCompare(b.word));
    const meanings = [...slice].sort((a, b) =>
      getCardPrimaryMeaning(a).localeCompare(getCardPrimaryMeaning(b))
    );
    return { words, meanings, total: slice.length };
  }, [pool]);

  if (pool.length < 2) {
    return (
      <div className="card empty-box">
        <p className="muted-text">
          {isTodayMode
            ? 'Phiên hôm nay cần ít nhất 2 từ vựng để chơi Test / Game.'
            : 'Cần ít nhất 2 từ vựng để chơi Test / Game.'}
        </p>
      </div>
    );
  }

  const handleQuizAnswer = (chosenId: string) => {
    if (!quizQuestion || pickedId) return;
    setPickedId(chosenId);
    const correct = chosenId === quizQuestion.target.id;
    const chosenCard = quizQuestion.options.find((o) => o.id === chosenId);
    if (correct) {
      setScore((s) => s + 10);
      setStreak((st) => st + 1);
      reviewCard(quizQuestion.target.id, 4, 6);
    } else {
      setStreak(0);
      reviewCard(quizQuestion.target.id, 1, 6);
    }
    logPractice('game', 1, quizQuestion.target.topicId, correct ? 100 : 0, {
      cardId: quizQuestion.target.id,
      isCorrect: correct,
      durationSec: 6,
      mistake: !correct
        ? {
            target: `${quizQuestion.target.word} (${getCardPrimaryMeaning(quizQuestion.target)})`,
            attempt: chosenCard ? getCardPrimaryMeaning(chosenCard) : 'Chọn sai nghĩa',
            reason: 'Test nhanh / Trắc nghiệm',
            cardId: quizQuestion.target.id,
            topicId: quizQuestion.target.topicId,
          }
        : undefined,
    });
  };

  const handleMatchMeaning = (meaningCardId: string) => {
    if (!selectedWordId || matchedIds.includes(meaningCardId)) return;
    if (selectedWordId === meaningCardId) {
      const next = [...matchedIds, meaningCardId];
      setMatchedIds(next);
      setSelectedWordId(null);
      setScore((s) => s + 15);
      reviewCard(meaningCardId, 4);
      if (next.length === matchSet.total) {
        logPractice('game', matchSet.total, undefined, 100);
      }
    } else {
      setWrongFlash(true);
      setTimeout(() => setWrongFlash(false), 450);
      setSelectedWordId(null);
    }
  };

  return (
    <div className="card stack-md">
      <div className="card-header">
        <div>
          <h3>Test nhanh &amp; Mini-Game</h3>
          <p className="muted-text">Kiểm tra phản xạ từ vựng — kết quả được đồng bộ thẳng vào lịch SRS</p>
        </div>
        <div className="toolbar-group">
          <span className="pill pill-amber">
            <Trophy size={14} /> {score} điểm • Streak {streak}
          </span>
          <div className="segmented">
            <button className={gameType === 'quiz' ? 'active' : ''} onClick={() => setGameType('quiz')}>
              <Gamepad2 size={14} /> Trắc nghiệm nhanh
            </button>
            <button
              className={gameType === 'match' ? 'active' : ''}
              onClick={() => {
                setGameType('match');
                setMatchedIds([]);
                setSelectedWordId(null);
              }}
            >
              Ghép cặp Từ – Nghĩa
            </button>
          </div>
        </div>
      </div>

      {gameType === 'quiz' && quizQuestion ? (
        <div className="stack-md">
          <div className="learn-prompt-box">
            <div className="toolbar-row">
              {quizQuestion.target.partOfSpeech && (
                <span className="pill pill-soft">{quizQuestion.target.partOfSpeech}</span>
              )}
              <button
                className="btn btn-ghost btn-sm"
                onClick={() =>
                  speakText(quizQuestion.target.word, { lang: state.settings.ttsLang })
                }
              >
                <Volume2 size={15} /> Nghe từ
              </button>
            </div>
            <div className="flashcard-word" style={{ fontSize: '1.9rem' }}>
              {quizQuestion.target.word}
            </div>
            {quizQuestion.target.phonetic && (
              <div className="muted-text">{quizQuestion.target.phonetic}</div>
            )}
          </div>

          <div className="quiz-options">
            {quizQuestion.options.map((opt) => {
              let cls = 'quiz-opt';
              if (pickedId) {
                if (opt.id === quizQuestion.target.id) cls += ' is-correct';
                else if (opt.id === pickedId) cls += ' is-wrong';
              }
              return (
                <button
                  key={opt.id}
                  type="button"
                  disabled={pickedId !== null}
                  className={cls}
                  onClick={() => handleQuizAnswer(opt.id)}
                >
                  {getCardPrimaryMeaning(opt)}
                </button>
              );
            })}
          </div>

          {pickedId && (
            <div className="center-row">
              <button
                className="btn btn-primary"
                onClick={() => {
                  setPickedId(null);
                  setRound((r) => r + 1);
                }}
              >
                Câu tiếp theo
              </button>
            </div>
          )}
        </div>
      ) : (
        <div className="stack-md">
          <p className="muted-text small-text">
            Chọn 1 từ tiếng Anh ở cột trái rồi chọn nghĩa tương ứng ở cột phải ({matchedIds.length}/{matchSet.total}).
          </p>
          <div className={`match-grid ${wrongFlash ? 'shake-error' : ''}`}>
            <div className="stack-sm">
              {matchSet.words.map((w) => {
                const isDone = matchedIds.includes(w.id);
                const isSelected = selectedWordId === w.id;
                return (
                  <button
                    key={w.id}
                    disabled={isDone}
                    className={`match-tile ${isDone ? 'is-done' : isSelected ? 'is-selected' : ''}`}
                    onClick={() => setSelectedWordId(w.id)}
                  >
                    <strong>{w.word}</strong>
                  </button>
                );
              })}
            </div>
            <div className="stack-sm">
              {matchSet.meanings.map((m) => {
                const isDone = matchedIds.includes(m.id);
                return (
                  <button
                    key={m.id}
                    disabled={isDone}
                    className={`match-tile ${isDone ? 'is-done' : ''}`}
                    onClick={() => handleMatchMeaning(m.id)}
                  >
                    {getCardPrimaryMeaning(m)}
                  </button>
                );
              })}
            </div>
          </div>

          {matchedIds.length === matchSet.total && (
            <div className="feedback-box is-success">
              <Trophy size={18} />
              <span>Hoàn thành ghép cặp xuất sắc!</span>
              <button
                className="btn btn-secondary btn-sm"
                onClick={() => {
                  setMatchedIds([]);
                  setSelectedWordId(null);
                }}
              >
                <RotateCcw size={14} /> Chơi lại
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
