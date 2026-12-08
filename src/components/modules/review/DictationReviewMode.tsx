import React, { useMemo, useState } from 'react';
import { ArrowRight, CheckCircle2, Eye, Headphones, Layers, Volume2 } from 'lucide-react';
import { useApp } from '../../../context/AppContext';
import { compareEnglishAttempt, speakText } from '../../../lib/speech';
import { VocabCard } from '../../../types';

interface DictationReviewModeProps {
  cards: VocabCard[];
  onOpenFlashcardForCard: (topicId: string) => void;
}

export const DictationReviewMode: React.FC<DictationReviewModeProps> = ({
  cards,
  onOpenFlashcardForCard,
}) => {
  const { state, reviewCard, logPractice } = useApp();
  const [cursor, setCursor] = useState(0);
  const [speed, setSpeed] = useState(0.9);
  const [userInput, setUserInput] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [showAnswer, setShowAnswer] = useState(false);
  const [startedAt, setStartedAt] = useState(() => Date.now());

  const card = cards[cursor % Math.max(cards.length, 1)] ?? null;
  const targetSentence = card ? card.example.trim() || card.word : '';

  const comparison = useMemo(() => {
    if (!submitted || !targetSentence) return null;
    return compareEnglishAttempt(targetSentence, userInput);
  }, [submitted, targetSentence, userInput]);

  if (!card) {
    return (
      <div className="card empty-box">
        <p className="muted-text">Chưa có thẻ nào trong bộ đang ôn để luyện Nghe Chép.</p>
      </div>
    );
  }

  const handleCheck = (e: React.FormEvent) => {
    e.preventDefault();
    if (!userInput.trim()) return;
    setSubmitted(true);
    const res = compareEnglishAttempt(targetSentence, userInput);
    const elapsedSec = Math.max(3, Math.round((Date.now() - startedAt) / 1000));
    const ok = res.accuracy >= 85;
    reviewCard(card.id, ok ? 4 : 1, elapsedSec);

    const missed = res.tokens.filter((t) => !t.matched).map((t) => t.word);
    logPractice('dictation', 1, card.topicId, res.accuracy, {
      cardId: card.id,
      isCorrect: ok,
      durationSec: elapsedSec,
      mistake:
        missed.length > 0
          ? {
              target: targetSentence,
              attempt: userInput.trim(),
              reason: `Nghe thiếu/sai: ${missed.slice(0, 4).join(', ')}`,
              cardId: card.id,
              topicId: card.topicId,
            }
          : undefined,
    });
  };

  const handleNext = () => {
    setCursor((c) => (c + 1) % cards.length);
    setUserInput('');
    setSubmitted(false);
    setShowAnswer(false);
    setStartedAt(Date.now());
  };

  return (
    <div className="card stack-md">
      <div className="card-header">
        <div>
          <h3>Nghe Chép (Dictation)</h3>
          <p className="muted-text small-text">
            Nghe câu chứa từ vựng đang ôn → Chép chính xác → Tự động cập nhật tiến độ SRS
          </p>
        </div>
        <div className="toolbar-group">
          <span className="pill">
            {(cursor % cards.length) + 1} / {cards.length}
          </span>
          <button
            className="btn btn-ghost btn-sm"
            onClick={() => onOpenFlashcardForCard(card.topicId)}
          >
            <Layers size={14} /> Flashcard
          </button>
        </div>
      </div>

      <div className="dictation-player">
        <button
          className="btn btn-primary"
          onClick={() => speakText(targetSentence, { lang: state.settings.ttsLang, rate: speed })}
        >
          <Headphones size={17} /> Phát audio
        </button>

        <div className="segmented">
          {[0.7, 0.85, 1.0].map((r) => (
            <button key={r} className={speed === r ? 'active' : ''} onClick={() => setSpeed(r)}>
              {r}x
            </button>
          ))}
        </div>

        <button className="btn btn-ghost btn-sm" onClick={() => setShowAnswer((s) => !s)}>
          <Eye size={15} /> {showAnswer ? 'Ẩn đáp án' : 'Xem đáp án'}
        </button>
      </div>

      {showAnswer && (
        <div className="context-banner">
          <div>
            <strong>Câu chuẩn:</strong> {targetSentence}
          </div>
          <div className="small-text muted-text">
            Từ trọng tâm: <strong>{card.word}</strong> ({card.meaning})
          </div>
        </div>
      )}

      <form onSubmit={handleCheck} className="stack-sm">
        <textarea
          rows={3}
          placeholder="Gõ lại chính xác nội dung tiếng Anh bạn nghe được..."
          value={userInput}
          onChange={(e) => setUserInput(e.target.value)}
        />
        <div className="toolbar-row">
          <button type="submit" className="btn btn-primary">
            <CheckCircle2 size={16} /> Chấm bài chép
          </button>
          <button type="button" className="btn btn-secondary" onClick={handleNext}>
            Câu tiếp <ArrowRight size={15} />
          </button>
        </div>
      </form>

      {comparison && (
        <div className="comparison-box">
          <div className="comparison-header">
            <strong>Độ chính xác: {comparison.accuracy}%</strong>
            <button
              className="btn btn-ghost btn-sm"
              onClick={() => speakText(targetSentence, { lang: state.settings.ttsLang, rate: 0.85 })}
            >
              <Volume2 size={14} /> Nghe lại câu chuẩn
            </button>
          </div>
          <div className="token-row">
            {comparison.tokens.map((t, i) => (
              <span key={`${t.word}-${i}`} className={`word-token ${t.matched ? 'hit' : 'miss'}`}>
                {t.word}
              </span>
            ))}
          </div>
          <div className="small-text muted-text" style={{ marginTop: 8 }}>
            Đáp án: <strong>{targetSentence}</strong> — ({card.word}: {card.meaning})
          </div>
        </div>
      )}
    </div>
  );
};
