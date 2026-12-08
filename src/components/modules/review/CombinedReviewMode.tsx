import React, { useMemo, useState } from 'react';
import { ArrowRight, CheckCircle2, Layers, Volume2, XCircle } from 'lucide-react';
import { useApp } from '../../../context/AppContext';
import { normalizeEnglishText, speakText } from '../../../lib/speech';
import { VocabCard } from '../../../types';

type StepType = 'mcq' | 'fill' | 'translate' | 'listen';

interface CombinedReviewModeProps {
  cards: VocabCard[];
  allPoolCards: VocabCard[];
  onOpenFlashcardForCard: (topicId: string) => void;
}

export const CombinedReviewMode: React.FC<CombinedReviewModeProps> = ({
  cards,
  allPoolCards,
  onOpenFlashcardForCard,
}) => {
  const { state, reviewCard, logPractice } = useApp();
  const [cursor, setCursor] = useState(0);
  const [typedAnswer, setTypedAnswer] = useState('');
  const [pickedOptionId, setPickedOptionId] = useState<string | null>(null);
  const [result, setResult] = useState<'idle' | 'correct' | 'wrong'>('idle');
  const [startedAt, setStartedAt] = useState(() => Date.now());

  const stepOrder: StepType[] = ['mcq', 'fill', 'translate', 'listen'];
  const currentCard = cards[cursor % Math.max(cards.length, 1)] ?? null;
  const currentType = stepOrder[cursor % stepOrder.length];

  const mcqOptions = useMemo(() => {
    if (!currentCard) return [];
    const pool = allPoolCards.length >= 4 ? allPoolCards : state.cards;
    const distractors = pool.filter((c) => c.id !== currentCard.id).slice(0, 3);
    return [currentCard, ...distractors].sort((a, b) => a.meaning.localeCompare(b.meaning));
  }, [currentCard, allPoolCards, state.cards]);

  if (!currentCard) {
    return (
      <div className="card empty-box">
        <p className="muted-text">Không có thẻ nào trong phạm vi đang chọn để luyện Kết hợp.</p>
      </div>
    );
  }

  const recordOutcome = (isCorrect: boolean, attemptText: string, reason: string) => {
    const elapsedSec = Math.max(2, Math.round((Date.now() - startedAt) / 1000));
    setResult(isCorrect ? 'correct' : 'wrong');
    reviewCard(currentCard.id, isCorrect ? 4 : 1, elapsedSec);
    logPractice('learn', 1, currentCard.topicId, isCorrect ? 100 : 0, {
      cardId: currentCard.id,
      isCorrect,
      durationSec: elapsedSec,
      mistake: !isCorrect
        ? {
            target: currentCard.word,
            attempt: attemptText,
            reason,
            cardId: currentCard.id,
            topicId: currentCard.topicId,
          }
        : undefined,
    });
  };

  const handleMcqPick = (chosen: VocabCard) => {
    if (result !== 'idle') return;
    setPickedOptionId(chosen.id);
    recordOutcome(
      chosen.id === currentCard.id,
      chosen.meaning,
      'Kết hợp (Trắc nghiệm nghĩa)'
    );
  };

  const handleTextSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (result !== 'idle' || !typedAnswer.trim()) return;
    const ok = normalizeEnglishText(typedAnswer) === normalizeEnglishText(currentCard.word);
    recordOutcome(
      ok,
      typedAnswer.trim(),
      currentType === 'listen'
        ? 'Kết hợp (Nghe & gõ từ)'
        : currentType === 'fill'
          ? 'Kết hợp (Điền câu)'
          : 'Kết hợp (Dịch Việt → Anh)'
    );
  };

  const nextCard = () => {
    setCursor((c) => (c + 1) % cards.length);
    setTypedAnswer('');
    setPickedOptionId(null);
    setResult('idle');
    setStartedAt(Date.now());
  };

  const maskedExample = currentCard.example
    ? currentCard.example.replace(
        new RegExp(currentCard.word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi'),
        '_____'
      )
    : `(${currentCard.partOfSpeech}) ${currentCard.meaning}`;

  const methodBadge: Record<StepType, string> = {
    mcq: 'Phương pháp 1/4: Trắc nghiệm nhận diện nghĩa',
    fill: 'Phương pháp 2/4: Điền từ vào câu ngữ cảnh',
    translate: 'Phương pháp 3/4: Dịch nghĩa Việt → Anh',
    listen: 'Phương pháp 4/4: Nghe phát âm & gõ lại từ',
  };

  return (
    <div className="card stack-md">
      <div className="card-header">
        <div>
          <span className="pill pill-purple">{methodBadge[currentType]}</span>
          <h3>Ôn kết hợp đa dạng phương pháp</h3>
        </div>
        <div className="toolbar-group">
          <span className="pill">
            Thẻ {(cursor % cards.length) + 1} / {cards.length}
          </span>
          <button
            className="btn btn-ghost btn-sm"
            onClick={() => onOpenFlashcardForCard(currentCard.topicId)}
          >
            <Layers size={14} /> Xem Flashcard
          </button>
        </div>
      </div>

      {currentType === 'mcq' && (
        <div className="stack-md">
          <div className="learn-prompt-box">
            <div className="toolbar-row">
              <span className="pill pill-soft">{currentCard.partOfSpeech}</span>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() =>
                  speakText(currentCard.word, {
                    lang: state.settings.ttsLang,
                    rate: state.settings.ttsRate,
                  })
                }
              >
                <Volume2 size={15} /> Nghe từ
              </button>
            </div>
            <div className="flashcard-word" style={{ fontSize: '2rem' }}>
              {currentCard.word}
            </div>
            {currentCard.phonetic && <div className="muted-text">{currentCard.phonetic}</div>}
          </div>

          <div className="quiz-options">
            {mcqOptions.map((opt) => {
              let cls = 'quiz-opt';
              if (result !== 'idle') {
                if (opt.id === currentCard.id) cls += ' is-correct';
                else if (opt.id === pickedOptionId) cls += ' is-wrong';
              }
              return (
                <button key={opt.id} className={cls} onClick={() => handleMcqPick(opt)}>
                  {opt.meaning}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {(currentType === 'fill' || currentType === 'translate' || currentType === 'listen') && (
        <form onSubmit={handleTextSubmit} className="stack-md">
          <div className="learn-prompt-box">
            {currentType === 'fill' && (
              <>
                <span className="small-text muted-text">Điền từ đúng vào chỗ trống:</span>
                <div className="learn-meaning">“{maskedExample}”</div>
                <span className="small-text muted-text">Nghĩa: {currentCard.meaning}</span>
              </>
            )}
            {currentType === 'translate' && (
              <>
                <span className="small-text muted-text">
                  Dịch sang tiếng Anh ({currentCard.partOfSpeech}):
                </span>
                <div className="learn-meaning">{currentCard.meaning}</div>
              </>
            )}
            {currentType === 'listen' && (
              <div className="toolbar-row">
                <div>
                  <span className="small-text muted-text">Nghe và gõ chính xác từ tiếng Anh:</span>
                  <div className="small-text muted-text">Nghĩa: {currentCard.meaning}</div>
                </div>
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() =>
                    speakText(currentCard.word, {
                      lang: state.settings.ttsLang,
                      rate: state.settings.ttsRate,
                    })
                  }
                >
                  <Volume2 size={15} /> Nghe phát âm
                </button>
              </div>
            )}
          </div>

          <div className="inline-input-row">
            <input
              placeholder="Nhập từ tiếng Anh..."
              value={typedAnswer}
              onChange={(e) => setTypedAnswer(e.target.value)}
              disabled={result !== 'idle'}
              autoFocus
            />
            {result === 'idle' && (
              <button type="submit" className="btn btn-primary">
                Kiểm tra
              </button>
            )}
          </div>
        </form>
      )}

      {result !== 'idle' && (
        <div className="stack-sm">
          <div className={`feedback-box ${result === 'correct' ? 'is-success' : 'is-error'}`}>
            {result === 'correct' ? <CheckCircle2 size={18} /> : <XCircle size={18} />}
            <div>
              {result === 'correct' ? 'Chính xác! ' : 'Chưa đúng. '}
              Đáp án: <strong>{currentCard.word}</strong> ({currentCard.meaning}) — Đã cập nhật
              lịch SRS.
            </div>
          </div>
          <div className="toolbar-row">
            <button
              className="btn btn-ghost btn-sm"
              onClick={() =>
                speakText(currentCard.example || currentCard.word, {
                  lang: state.settings.ttsLang,
                })
              }
            >
              <Volume2 size={15} /> Nghe câu ví dụ
            </button>
            <button className="btn btn-primary" onClick={nextCard}>
              Thẻ tiếp theo <ArrowRight size={15} />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
