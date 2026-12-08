import React, { useMemo, useState } from 'react';
import { ArrowRight, CheckCircle2, Layers, Volume2, XCircle } from 'lucide-react';
import { useApp } from '../../../context/AppContext';
import { normalizeEnglishText, speakText } from '../../../lib/speech';
import { VocabCard } from '../../../types';
import { GrammarMode } from '../practice/GrammarMode';

interface GrammarReviewModeProps {
  cards: VocabCard[];
  allPoolCards: VocabCard[];
  onOpenFlashcardForCard: (topicId: string) => void;
}

export const GrammarReviewMode: React.FC<GrammarReviewModeProps> = ({
  cards,
  allPoolCards,
  onOpenFlashcardForCard,
}) => {
  const { state, reviewCard, logPractice } = useApp();
  const [subMode, setSubMode] = useState<
    'sentence-fill' | 'translate-vi-en' | 'translate-en-vi' | 'lessons'
  >('sentence-fill');
  const [cursor, setCursor] = useState(0);
  const [typed, setTyped] = useState('');
  const [pickedId, setPickedId] = useState<string | null>(null);
  const [status, setStatus] = useState<'idle' | 'correct' | 'wrong'>('idle');
  const [startedAt, setStartedAt] = useState(() => Date.now());

  const activeCards = useMemo(() => {
    if (subMode === 'sentence-fill') {
      const withEx = cards.filter((c) => c.example.trim().length > 0);
      return withEx.length > 0 ? withEx : cards;
    }
    return cards;
  }, [cards, subMode]);

  const card = activeCards[cursor % Math.max(activeCards.length, 1)] ?? null;

  const enToViOptions = useMemo(() => {
    if (!card) return [];
    const pool = allPoolCards.length >= 4 ? allPoolCards : state.cards;
    const others = pool.filter((c) => c.id !== card.id).slice(0, 3);
    return [card, ...others].sort((a, b) => a.meaning.localeCompare(b.meaning));
  }, [card, allPoolCards, state.cards]);

  if (!card) {
    return (
      <div className="card empty-box">
        <p className="muted-text">Chưa có thẻ nào để luyện Ngữ pháp (Điền câu &amp; Dịch từ).</p>
      </div>
    );
  }

  const submitTyped = (e: React.FormEvent) => {
    e.preventDefault();
    if (status !== 'idle' || !typed.trim()) return;
    const isCorrect = normalizeEnglishText(typed) === normalizeEnglishText(card.word);
    const elapsedSec = Math.max(2, Math.round((Date.now() - startedAt) / 1000));
    setStatus(isCorrect ? 'correct' : 'wrong');
    reviewCard(card.id, isCorrect ? 4 : 1, elapsedSec);
    logPractice('grammar', 1, card.topicId, isCorrect ? 100 : 0, {
      cardId: card.id,
      isCorrect,
      durationSec: elapsedSec,
      mistake: !isCorrect
        ? {
            target: card.word,
            attempt: typed.trim(),
            reason: subMode === 'sentence-fill' ? 'Ngữ pháp: Điền câu' : 'Ngữ pháp: Dịch từ Việt → Anh',
            cardId: card.id,
            topicId: card.topicId,
          }
        : undefined,
    });
  };

  const pickEnToVi = (chosen: VocabCard) => {
    if (status !== 'idle') return;
    setPickedId(chosen.id);
    const isCorrect = chosen.id === card.id;
    const elapsedSec = Math.max(2, Math.round((Date.now() - startedAt) / 1000));
    setStatus(isCorrect ? 'correct' : 'wrong');
    reviewCard(card.id, isCorrect ? 4 : 1, elapsedSec);
    logPractice('grammar', 1, card.topicId, isCorrect ? 100 : 0, {
      cardId: card.id,
      isCorrect,
      durationSec: elapsedSec,
      mistake: !isCorrect
        ? {
            target: `${card.word} = ${card.meaning}`,
            attempt: chosen.meaning,
            reason: 'Ngữ pháp: Dịch từ Anh → Việt',
            cardId: card.id,
            topicId: card.topicId,
          }
        : undefined,
    });
  };

  const handleNext = () => {
    setCursor((c) => (c + 1) % activeCards.length);
    setTyped('');
    setPickedId(null);
    setStatus('idle');
    setStartedAt(Date.now());
  };

  const blankSentence = card.example
    ? card.example.replace(
        new RegExp(card.word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi'),
        '________'
      )
    : `(${card.partOfSpeech}) ________ — ${card.meaning}`;

  return (
    <div className="card stack-md">
      <div className="card-header">
        <div>
          <h3>Ngữ pháp: Điền câu &amp; Dịch từ</h3>
          <p className="muted-text small-text">
            Luyện dùng đúng từ trong cấu trúc câu và dịch hai chiều, tự động đồng bộ lịch SRS
          </p>
        </div>

        <div className="segmented">
          <button
            className={subMode === 'sentence-fill' ? 'active' : ''}
            onClick={() => {
              setSubMode('sentence-fill');
              setStatus('idle');
              setTyped('');
            }}
          >
            Điền câu
          </button>
          <button
            className={subMode === 'translate-vi-en' ? 'active' : ''}
            onClick={() => {
              setSubMode('translate-vi-en');
              setStatus('idle');
              setTyped('');
            }}
          >
            Dịch Việt → Anh
          </button>
          <button
            className={subMode === 'translate-en-vi' ? 'active' : ''}
            onClick={() => {
              setSubMode('translate-en-vi');
              setStatus('idle');
              setPickedId(null);
            }}
          >
            Dịch Anh → Việt
          </button>
          <button
            className={subMode === 'lessons' ? 'active' : ''}
            onClick={() => setSubMode('lessons')}
          >
            Bài học &amp; Quiz
          </button>
        </div>
      </div>

      {subMode === 'lessons' ? (
        <GrammarMode topicId={card.topicId} />
      ) : (
        <>
          <div className="toolbar-row">
        <span className="pill">
          Câu {(cursor % activeCards.length) + 1} / {activeCards.length}
        </span>
        <button
          className="btn btn-ghost btn-sm"
          onClick={() => onOpenFlashcardForCard(card.topicId)}
        >
          <Layers size={14} /> Xem Flashcard
        </button>
      </div>

      {subMode === 'sentence-fill' && (
        <form onSubmit={submitTyped} className="stack-md">
          <div className="learn-prompt-box">
            <span className="pill pill-soft">Loại từ: {card.partOfSpeech}</span>
            <div className="learn-meaning">“{blankSentence}”</div>
            <div className="small-text muted-text">
              Gợi ý nghĩa: {card.exampleTranslation || card.meaning}
            </div>
          </div>

          <div className="inline-input-row">
            <input
              placeholder="Gõ từ tiếng Anh điền vào chỗ trống..."
              value={typed}
              onChange={(e) => setTyped(e.target.value)}
              disabled={status !== 'idle'}
              autoFocus
            />
            {status === 'idle' && (
              <button type="submit" className="btn btn-primary">
                Kiểm tra
              </button>
            )}
          </div>
        </form>
      )}

      {subMode === 'translate-vi-en' && (
        <form onSubmit={submitTyped} className="stack-md">
          <div className="learn-prompt-box">
            <span className="pill pill-soft">Dịch sang tiếng Anh ({card.partOfSpeech})</span>
            <div className="learn-meaning">{card.meaning}</div>
            {card.collocations.length > 0 && (
              <div className="small-text muted-text">
                Cụm hay đi kèm: {card.collocations.join(' • ')}
              </div>
            )}
          </div>

          <div className="inline-input-row">
            <input
              placeholder="Gõ từ / cụm từ tiếng Anh tương ứng..."
              value={typed}
              onChange={(e) => setTyped(e.target.value)}
              disabled={status !== 'idle'}
              autoFocus
            />
            {status === 'idle' && (
              <button type="submit" className="btn btn-primary">
                Kiểm tra
              </button>
            )}
          </div>
        </form>
      )}

      {subMode === 'translate-en-vi' && (
        <div className="stack-md">
          <div className="learn-prompt-box">
            <div className="toolbar-row">
              <span className="pill pill-soft">{card.partOfSpeech}</span>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => speakText(card.word, { lang: state.settings.ttsLang })}
              >
                <Volume2 size={15} /> Nghe từ
              </button>
            </div>
            <div className="flashcard-word" style={{ fontSize: '2rem' }}>
              {card.word}
            </div>
            {card.phonetic && <div className="muted-text">{card.phonetic}</div>}
          </div>

          <div className="quiz-options">
            {enToViOptions.map((opt) => {
              let cls = 'quiz-opt';
              if (status !== 'idle') {
                if (opt.id === card.id) cls += ' is-correct';
                else if (opt.id === pickedId) cls += ' is-wrong';
              }
              return (
                <button key={opt.id} className={cls} onClick={() => pickEnToVi(opt)}>
                  {opt.meaning}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {status !== 'idle' && (
        <div className="stack-sm">
          <div className={`feedback-box ${status === 'correct' ? 'is-success' : 'is-error'}`}>
            {status === 'correct' ? <CheckCircle2 size={18} /> : <XCircle size={18} />}
            <div>
              {status === 'correct' ? 'Chính xác! ' : 'Chưa đúng. '}
              <strong>{card.word}</strong> ({card.meaning})
              {card.example ? ` — “${card.example}”` : ''}
            </div>
          </div>
          <div className="toolbar-row">
            <button
              className="btn btn-ghost btn-sm"
              onClick={() =>
                speakText(card.example || card.word, { lang: state.settings.ttsLang })
              }
            >
              <Volume2 size={15} /> Nghe câu chuẩn
            </button>
            <button className="btn btn-primary" onClick={handleNext}>
              Câu tiếp theo <ArrowRight size={15} />
            </button>
          </div>
        </div>
      )}
        </>
      )}
    </div>
  );
};
