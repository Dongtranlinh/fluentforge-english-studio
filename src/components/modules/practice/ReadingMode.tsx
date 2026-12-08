import React, { useMemo, useState } from 'react';
import { BookOpen, CheckCircle2, Volume2, XCircle } from 'lucide-react';
import { useApp } from '../../../context/AppContext';
import { speakText } from '../../../lib/speech';

export const ReadingMode: React.FC<{ topicId: string }> = ({ topicId }) => {
  const { state, logPractice } = useApp();

  const passages = useMemo(() => {
    const filtered = state.readingPassages.filter((r) => topicId === 'all' || r.topicId === topicId);
    return filtered.length ? filtered : state.readingPassages;
  }, [state.readingPassages, topicId]);

  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [activeWord, setActiveWord] = useState<string | null>(null);

  const selectedCard = useMemo(() => {
    if (!activeWord) return null;
    return state.cards.find((c) => c.word.toLowerCase() === activeWord.toLowerCase()) ?? null;
  }, [activeWord, state.cards]);

  const renderParagraphWithHighlights = (text: string, targetWords: string[]) => {
    if (targetWords.length === 0) return text;
    const escaped = targetWords.map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
    const regex = new RegExp(`\\b(${escaped.join('|')})\\b`, 'gi');
    const parts = text.split(regex);

    return parts.map((part, idx) => {
      const matched = targetWords.find((w) => w.toLowerCase() === part.toLowerCase());
      if (!matched) return <React.Fragment key={idx}>{part}</React.Fragment>;
      return (
        <button
          key={idx}
          type="button"
          className="reading-highlight-word"
          onClick={() => setActiveWord(matched)}
          title="Nhấn để xem nghĩa & phát âm"
        >
          {part}
        </button>
      );
    });
  };

  return (
    <div className="stack-md">
      {passages.map((passage) => (
        <div key={passage.id} className="card stack-md">
          <div className="card-header">
            <div>
              <span className="pill pill-soft">
                <BookOpen size={13} /> Đọc hiểu • Level {passage.level}
              </span>
              <h3>{passage.title}</h3>
            </div>
            <button
              className="btn btn-secondary btn-sm"
              onClick={() =>
                speakText(passage.paragraphs.join(' '), {
                  lang: state.settings.ttsLang,
                  rate: state.settings.ttsRate,
                })
              }
            >
              <Volume2 size={15} /> Nghe cả bài
            </button>
          </div>

          <div className="reading-body">
            {passage.paragraphs.map((p, idx) => (
              <p key={idx}>{renderParagraphWithHighlights(p, passage.targetWords)}</p>
            ))}
          </div>

          {activeWord && (
            <div className="mini-vocab-popover">
              <div>
                <strong>{selectedCard?.word ?? activeWord}</strong>{' '}
                {selectedCard?.phonetic && (
                  <span className="muted-text small-text">{selectedCard.phonetic}</span>
                )}
                <div>{selectedCard?.meaning ?? 'Từ trọng tâm trong bài đọc'}</div>
              </div>
              <button
                className="btn btn-ghost btn-sm"
                onClick={() =>
                  speakText(selectedCard?.word ?? activeWord, { lang: state.settings.ttsLang })
                }
              >
                <Volume2 size={15} /> Nghe
              </button>
            </div>
          )}

          <div className="stack-md">
            <strong>Câu hỏi đọc hiểu:</strong>
            {passage.questions.map((q, qIdx) => {
              const chosen = answers[q.id];
              const isAnswered = chosen !== undefined;
              const isCorrect = chosen === q.correctIndex;
              return (
                <div key={q.id} className="quiz-card">
                  <p>
                    <strong>Câu {qIdx + 1}:</strong> {q.question}
                  </p>
                  <div className="quiz-options">
                    {q.options.map((opt, oIdx) => {
                      let cls = 'quiz-opt';
                      if (isAnswered) {
                        if (oIdx === q.correctIndex) cls += ' is-correct';
                        else if (oIdx === chosen) cls += ' is-wrong';
                      }
                      return (
                        <button
                          key={oIdx}
                          className={cls}
                          onClick={() => {
                            setAnswers((prev) => ({ ...prev, [q.id]: oIdx }));
                            const right = oIdx === q.correctIndex;
                            logPractice('reading', 1, passage.topicId, right ? 100 : 0, {
                              isCorrect: right,
                              durationSec: 25,
                              mistake: !right
                                ? {
                                    target: q.options[q.correctIndex],
                                    attempt: opt,
                                    reason: `Đọc hiểu: ${q.question.slice(0, 60)}`,
                                    topicId: passage.topicId,
                                  }
                                : undefined,
                            });
                          }}
                        >
                          {opt}
                        </button>
                      );
                    })}
                  </div>
                  {isAnswered && (
                    <div className={`feedback-box ${isCorrect ? 'is-success' : 'is-error'}`}>
                      {isCorrect ? <CheckCircle2 size={16} /> : <XCircle size={16} />}
                      <span>{q.explanation}</span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
};
