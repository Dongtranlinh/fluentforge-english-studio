import React, { useMemo, useState } from 'react';
import { ArrowRight, CheckCircle2, Eye, Headphones, Volume2 } from 'lucide-react';
import { useApp } from '../../../context/AppContext';
import { compareEnglishAttempt, speakText } from '../../../lib/speech';

export const DictationMode: React.FC<{ topicId: string }> = ({ topicId }) => {
  const { state, logPractice } = useApp();

  // Combine dedicated dictation items + card example sentences from the selected topic
  const items = useMemo(() => {
    const dedicated = state.dictationItems
      .filter((d) => topicId === 'all' || d.topicId === topicId)
      .map((d) => ({
        id: d.id,
        topicId: d.topicId,
        sentence: d.sentence,
        hintVi: d.hintVi,
        focusWord: d.focusWord,
      }));

    const fromCards = state.cards
      .filter((c) => (topicId === 'all' || c.topicId === topicId) && c.example.trim().length > 10)
      .map((c) => ({
        id: `card-dict-${c.id}`,
        topicId: c.topicId,
        sentence: c.example,
        hintVi: c.exampleTranslation || c.meaning,
        focusWord: c.word,
      }));

    const merged = [...dedicated];
    for (const fc of fromCards) {
      if (!merged.some((m) => m.sentence.toLowerCase() === fc.sentence.toLowerCase())) {
        merged.push(fc);
      }
    }
    return merged;
  }, [state.dictationItems, state.cards, topicId]);

  const [idx, setIdx] = useState(0);
  const [speed, setSpeed] = useState(0.9);
  const [userInput, setUserInput] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [showAnswer, setShowAnswer] = useState(false);

  const item = items[idx % Math.max(items.length, 1)];
  const comparison = useMemo(() => {
    if (!submitted || !item) return null;
    return compareEnglishAttempt(item.sentence, userInput);
  }, [submitted, item, userInput]);

  if (!item) {
    return (
      <div className="card empty-box">
        <p className="muted-text">Chủ đề này chưa có câu ví dụ nào để luyện Nghe Chép.</p>
      </div>
    );
  }

  const handleCheck = (e: React.FormEvent) => {
    e.preventDefault();
    if (!userInput.trim()) return;
    setSubmitted(true);
    const res = compareEnglishAttempt(item.sentence, userInput);
    const missed = res.tokens.filter((t) => !t.matched).map((t) => t.word);
    logPractice('dictation', 1, item.topicId, res.accuracy, {
      isCorrect: res.accuracy >= 85,
      durationSec: 25,
      mistake:
        missed.length > 0
          ? {
              target: item.sentence,
              attempt: userInput.trim(),
              reason: `Nghe thiếu/sai: ${missed.slice(0, 4).join(', ')}`,
              topicId: item.topicId,
            }
          : undefined,
    });
  };

  const handleNext = () => {
    setIdx((i) => (i + 1) % items.length);
    setUserInput('');
    setSubmitted(false);
    setShowAnswer(false);
  };

  return (
    <div className="card stack-md">
      <div className="card-header">
        <div>
          <h3>Nghe Chép Chính Tả (Dictation)</h3>
          <p className="muted-text">Nghe audio câu tiếng Anh → Chép chính xác từng từ → So lỗi chi tiết</p>
        </div>
        <span className="pill">
          {(idx % items.length) + 1} / {items.length}
        </span>
      </div>

      <div className="dictation-player">
        <button
          className="btn btn-primary"
          onClick={() => speakText(item.sentence, { lang: state.settings.ttsLang, rate: speed })}
        >
          <Headphones size={17} /> Phát audio câu này
        </button>

        <div className="segmented">
          {[0.7, 0.85, 1.0].map((r) => (
            <button key={r} className={speed === r ? 'active' : ''} onClick={() => setSpeed(r)}>
              {r}x
            </button>
          ))}
        </div>

        <button
          className="btn btn-ghost btn-sm"
          onClick={() => setShowAnswer((s) => !s)}
        >
          <Eye size={15} /> {showAnswer ? 'Ẩn đáp án' : 'Xem gợi ý / đáp án'}
        </button>
      </div>

      {showAnswer && (
        <div className="context-banner">
          <div>
            <strong>Đáp án:</strong> {item.sentence}
          </div>
          {item.hintVi && <div className="small-text muted-text">Nghĩa: {item.hintVi}</div>}
        </div>
      )}

      <form onSubmit={handleCheck} className="stack-sm">
        <textarea
          rows={3}
          placeholder="Nghe kỹ và gõ lại chính xác câu tiếng Anh bạn nghe được..."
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
              onClick={() => speakText(item.sentence, { lang: state.settings.ttsLang, rate: 0.85 })}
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
            Câu chuẩn: <strong>{item.sentence}</strong>
          </div>
        </div>
      )}
    </div>
  );
};
