import React, { useMemo, useState } from 'react';
import { ArrowRight, CheckCircle2, HelpCircle, Volume2, XCircle } from 'lucide-react';
import { useApp } from '../../../context/AppContext';
import { normalizeEnglishText, speakText } from '../../../lib/speech';

export const LearnMode: React.FC<{ topicId: string }> = ({ topicId }) => {
  const { state, reviewCard, logPractice } = useApp();
  const cards = useMemo(
    () => state.cards.filter((c) => topicId === 'all' || c.topicId === topicId),
    [state.cards, topicId]
  );

  const [index, setIndex] = useState(0);
  const [answer, setAnswer] = useState('');
  const [checked, setChecked] = useState<'idle' | 'correct' | 'wrong'>('idle');
  const [showHint, setShowHint] = useState(false);
  const [startedAt, setStartedAt] = useState(() => Date.now());

  const card = cards[index % Math.max(cards.length, 1)];

  if (!card) {
    return (
      <div className="card empty-box">
        <p className="muted-text">Chủ đề này chưa có từ vựng nào để học.</p>
      </div>
    );
  }

  const maskedExample = card.example
    ? card.example.replace(new RegExp(card.word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi'), '_____')
    : '';

  const handleCheck = (e: React.FormEvent) => {
    e.preventDefault();
    if (!answer.trim()) return;
    const isCorrect = normalizeEnglishText(answer) === normalizeEnglishText(card.word);
    const elapsedSec = Math.max(2, Math.round((Date.now() - startedAt) / 1000));
    setChecked(isCorrect ? 'correct' : 'wrong');
    reviewCard(card.id, isCorrect ? 4 : 1, elapsedSec);
    logPractice('learn', 1, card.topicId, isCorrect ? 100 : 0, {
      cardId: card.id,
      isCorrect,
      durationSec: elapsedSec,
      mistake: !isCorrect
        ? {
            target: card.word,
            attempt: answer.trim(),
            reason: 'Gõ sai từ Active Recall',
            cardId: card.id,
            topicId: card.topicId,
          }
        : undefined,
    });
  };

  const handleNext = () => {
    setIndex((i) => (i + 1) % cards.length);
    setAnswer('');
    setChecked('idle');
    setShowHint(false);
    setStartedAt(Date.now());
  };

  return (
    <div className="card stack-md">
      <div className="card-header">
        <div>
          <h3>Học chủ động (Active Recall)</h3>
          <p className="muted-text">Nhìn nghĩa tiếng Việt &amp; câu ngữ cảnh rồi tự gõ lại từ tiếng Anh</p>
        </div>
        <span className="pill">
          {(index % cards.length) + 1} / {cards.length}
        </span>
      </div>

      <div className="learn-prompt-box">
        <span className="pill pill-soft">{card.partOfSpeech}</span>
        <div className="learn-meaning">{card.meaning}</div>
        {maskedExample && <p className="muted-text">Ví dụ: “{maskedExample}”</p>}
        {showHint && (
          <p className="small-text highlight-text">
            Gợi ý: Bắt đầu bằng <strong>{card.word.slice(0, 2)}...</strong> ({card.word.length} ký tự) {card.phonetic}
          </p>
        )}
      </div>

      <form onSubmit={handleCheck} className="stack-sm">
        <div className="inline-input-row">
          <input
            type="text"
            placeholder="Gõ từ hoặc cụm từ tiếng Anh..."
            value={answer}
            onChange={(e) => setAnswer(e.target.value)}
            disabled={checked !== 'idle'}
            autoFocus
          />
          {checked === 'idle' ? (
            <button type="submit" className="btn btn-primary">
              Kiểm tra
            </button>
          ) : (
            <button type="button" className="btn btn-primary" onClick={handleNext}>
              Câu tiếp <ArrowRight size={15} />
            </button>
          )}
        </div>

        <div className="toolbar-row">
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={() => setShowHint((h) => !h)}
          >
            <HelpCircle size={15} /> {showHint ? 'Ẩn gợi ý' : 'Xem gợi ý chữ đầu'}
          </button>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={() =>
              speakText(card.word, { lang: state.settings.ttsLang, rate: state.settings.ttsRate })
            }
          >
            <Volume2 size={15} /> Nghe phát âm mẫu
          </button>
        </div>
      </form>

      {checked !== 'idle' && (
        <div className={`feedback-box ${checked === 'correct' ? 'is-success' : 'is-error'}`}>
          {checked === 'correct' ? (
            <>
              <CheckCircle2 size={18} />
              <div>
                <strong>Chính xác!</strong> — <code>{card.word}</code> ({card.phonetic})
              </div>
            </>
          ) : (
            <>
              <XCircle size={18} />
              <div>
                <strong>Chưa đúng.</strong> Đáp án là: <strong>{card.word}</strong> {card.phonetic}
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
};
