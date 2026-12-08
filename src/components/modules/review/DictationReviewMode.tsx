import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Eye,
  Headphones,
  HelpCircle,
  Keyboard,
  Layers,
  Square,
  Volume2,
} from 'lucide-react';
import { useApp } from '../../../context/AppContext';
import { getCardPrimaryMeaning } from '../../../lib/srs';
import { compareEnglishAttempt, speakText, stopSpeaking } from '../../../lib/speech';
import { VocabCard } from '../../../types';

interface DictationReviewModeProps {
  cards: VocabCard[];
  scopeKey?: string;
  isTodayMode?: boolean;
  onOpenFlashcardForCard: (topicId: string) => void;
}

export const DictationReviewMode: React.FC<DictationReviewModeProps> = ({
  cards,
  isTodayMode = false,
  onOpenFlashcardForCard,
}) => {
  const { state, reviewCard, logPractice } = useApp();
  const [cursor, setCursor] = useState(0);
  const [speed, setSpeed] = useState(0.9);
  const [userInput, setUserInput] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [showAnswer, setShowAnswer] = useState(false);
  const [showFirstLetterHint, setShowFirstLetterHint] = useState(false);
  const [startedAt, setStartedAt] = useState(() => Date.now());

  const [lockedCards] = useState<VocabCard[]>(() => cards);
  const card = lockedCards[cursor % Math.max(lockedCards.length, 1)] ?? null;
  const targetSentence = card ? card.example.trim() || card.word : '';

  const comparison = useMemo(() => {
    if (!submitted || !targetSentence) return null;
    return compareEnglishAttempt(targetSentence, userInput);
  }, [submitted, targetSentence, userInput]);

  const firstLetterHint = useMemo(() => {
    if (!targetSentence) return '';
    return targetSentence
      .split(/\s+/)
      .map((w) => {
        const clean = w.replace(/[^a-zA-Z0-9']/g, '');
        if (clean.length <= 1) return w;
        return `${w[0]}${'_'.repeat(Math.min(clean.length - 1, 6))}`;
      })
      .join(' ');
  }, [targetSentence]);

  const gradeCurrent = useCallback(() => {
    if (!card || submitted || !userInput.trim()) return;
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
  }, [card, submitted, userInput, targetSentence, startedAt, reviewCard, logPractice]);

  const handleNext = useCallback(() => {
    if (lockedCards.length === 0) return;
    stopSpeaking();
    setCursor((c) => (c + 1) % lockedCards.length);
    setUserInput('');
    setSubmitted(false);
    setShowAnswer(false);
    setShowFirstLetterHint(false);
    setStartedAt(Date.now());
  }, [lockedCards.length]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (!card || !targetSentence) return;

      // Ctrl+Space or Alt+P -> Play audio
      if ((e.ctrlKey && e.code === 'Space') || (e.altKey && e.key.toLowerCase() === 'p')) {
        e.preventDefault();
        speakText(targetSentence, { lang: state.settings.ttsLang, rate: speed });
        return;
      }

      // Alt+S -> Stop audio
      if (e.altKey && e.key.toLowerCase() === 's') {
        e.preventDefault();
        stopSpeaking();
        return;
      }

      // Ctrl+Enter -> Check attempt
      if (e.ctrlKey && e.key === 'Enter') {
        e.preventDefault();
        gradeCurrent();
        return;
      }

      // Alt+ArrowRight -> Next sentence
      if (e.altKey && e.key === 'ArrowRight') {
        e.preventDefault();
        handleNext();
        return;
      }

      // Alt+H -> Toggle answer
      if (e.altKey && e.key.toLowerCase() === 'h') {
        e.preventDefault();
        setShowAnswer((s) => !s);
        return;
      }

      // Alt+G -> Toggle letter hint
      if (e.altKey && e.key.toLowerCase() === 'g') {
        e.preventDefault();
        setShowFirstLetterHint((s) => !s);
        return;
      }

      // Alt+1 / Alt+2 / Alt+3 -> Speed presets
      if (e.altKey && (e.key === '1' || e.key === '2' || e.key === '3')) {
        e.preventDefault();
        const rates = [0.7, 0.85, 1.0];
        setSpeed(rates[Number(e.key) - 1]);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      stopSpeaking();
    };
  }, [card, targetSentence, state.settings.ttsLang, speed, gradeCurrent, handleNext]);

  if (!card) {
    return (
      <div className="card empty-box">
        <p className="muted-text">
          {isTodayMode
            ? 'Không còn thẻ nào trong Phiên hôm nay để luyện Nghe Chép.'
            : 'Chưa có thẻ nào trong bộ đang ôn để luyện Nghe Chép.'}
        </p>
      </div>
    );
  }

  const handleCheck = (e: React.FormEvent) => {
    e.preventDefault();
    gradeCurrent();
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
            {(cursor % lockedCards.length) + 1} / {lockedCards.length}
          </span>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={() => onOpenFlashcardForCard(card.topicId)}
          >
            <Layers size={14} /> Flashcard
          </button>
        </div>
      </div>

      <div className="dictation-player">
        <button
          type="button"
          className="btn btn-primary"
          onClick={() => speakText(targetSentence, { lang: state.settings.ttsLang, rate: speed })}
          title="Phím tắt: Alt+P hoặc Ctrl+Space"
        >
          <Headphones size={17} /> Phát audio (Alt+P)
        </button>

        <button
          type="button"
          className="btn btn-secondary btn-sm"
          onClick={() => speakText(targetSentence, { lang: state.settings.ttsLang, rate: 0.7 })}
          title="Nghe chậm 0.7x"
        >
          <Volume2 size={14} /> Nghe chậm (0.7x)
        </button>

        <button
          type="button"
          className="btn btn-ghost btn-sm"
          onClick={stopSpeaking}
          title="Dừng phát (Alt+S)"
        >
          <Square size={14} /> Dừng
        </button>

        <div className="segmented">
          {[0.7, 0.85, 1.0].map((r) => (
            <button
              key={r}
              type="button"
              className={speed === r ? 'active' : ''}
              onClick={() => setSpeed(r)}
            >
              {r}x
            </button>
          ))}
        </div>

        <button
          type="button"
          className="btn btn-ghost btn-sm"
          onClick={() => setShowFirstLetterHint((s) => !s)}
          title="Phím tắt: Alt+G"
        >
          <HelpCircle size={15} /> {showFirstLetterHint ? 'Ẩn gợi ý' : 'Gợi ý chữ cái (Alt+G)'}
        </button>

        <button
          type="button"
          className="btn btn-ghost btn-sm"
          onClick={() => setShowAnswer((s) => !s)}
          title="Phím tắt: Alt+H"
        >
          <Eye size={15} /> {showAnswer ? 'Ẩn đáp án' : 'Xem đáp án (Alt+H)'}
        </button>
      </div>

      {showFirstLetterHint && (
        <div className="context-banner">
          <div className="small-text">
            <strong>Gợi ý khung từ:</strong> <code>{firstLetterHint}</code>
          </div>
          <div className="small-text muted-text">
            Nghĩa từ trọng tâm: {getCardPrimaryMeaning(card)}
          </div>
        </div>
      )}

      {showAnswer && (
        <div className="context-banner">
          <div>
            <strong>Câu chuẩn:</strong> {targetSentence}
          </div>
          <div className="small-text muted-text">
            Từ trọng tâm: <strong>{card.word}</strong> ({getCardPrimaryMeaning(card)})
          </div>
        </div>
      )}

      <form onSubmit={handleCheck} className="stack-sm">
        <textarea
          rows={3}
          placeholder="Gõ lại chính xác nội dung tiếng Anh bạn nghe được... (Ctrl+Enter để chấm)"
          value={userInput}
          disabled={submitted}
          onChange={(e) => setUserInput(e.target.value)}
        />
        <div className="toolbar-row">
          <div className="toolbar-group">
            <button type="submit" className="btn btn-primary" disabled={submitted}>
              <CheckCircle2 size={16} /> Chấm bài chép (Ctrl+Enter)
            </button>
            <button type="button" className="btn btn-secondary" onClick={handleNext}>
              Câu tiếp (Alt+→) <ArrowRight size={15} />
            </button>
          </div>
          <span className="small-text muted-text">
            <Keyboard size={13} style={{ display: 'inline', verticalAlign: '-2px' }} /> Phím tắt:
            Alt+P (Phát) • Alt+S (Dừng) • Alt+G (Gợi ý) • Alt+H (Đáp án) • Alt+1/2/3 (Tốc độ)
          </span>
        </div>
      </form>

      {comparison && (
        <div className="comparison-box">
          <div className="comparison-header">
            <strong>Độ chính xác: {comparison.accuracy}%</strong>
            <button
              type="button"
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
            Đáp án: <strong>{targetSentence}</strong> — ({card.word}: {getCardPrimaryMeaning(card)})
          </div>
        </div>
      )}
    </div>
  );
};
