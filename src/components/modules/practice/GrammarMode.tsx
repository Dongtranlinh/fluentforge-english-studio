import React, { useMemo, useState } from 'react';
import { CheckCircle2, Volume2, XCircle } from 'lucide-react';
import { useApp } from '../../../context/AppContext';
import { speakText } from '../../../lib/speech';

export const GrammarMode: React.FC<{ topicId: string }> = ({ topicId }) => {
  const { state, logPractice } = useApp();

  const lessons = useMemo(() => {
    const filtered = state.grammarLessons.filter((g) => topicId === 'all' || g.topicId === topicId);
    return filtered.length ? filtered : state.grammarLessons;
  }, [state.grammarLessons, topicId]);

  const [selectedAnswers, setSelectedAnswers] = useState<Record<string, number>>({});

  const handleChoose = (
    questionId: string,
    optionIdx: number,
    correctIdx: number,
    lessonTopicId: string,
    promptText: string,
    chosenText: string,
    correctText: string
  ) => {
    setSelectedAnswers((prev) => ({ ...prev, [questionId]: optionIdx }));
    const isCorrect = optionIdx === correctIdx;
    logPractice('grammar', 1, lessonTopicId, isCorrect ? 100 : 0, {
      isCorrect,
      durationSec: 15,
      mistake: !isCorrect
        ? {
            target: correctText,
            attempt: chosenText,
            reason: `Ngữ pháp: ${promptText.slice(0, 60)}`,
            topicId: lessonTopicId,
          }
        : undefined,
    });
  };

  return (
    <div className="stack-md">
      {lessons.map((lesson) => (
        <div key={lesson.id} className="card stack-md">
          <div>
            <span className="pill pill-soft">Ngữ pháp trọng tâm</span>
            <h3>{lesson.title}</h3>
          </div>

          <div className="grammar-pattern">{lesson.pattern}</div>
          <p className="muted-text">{lesson.explanation}</p>

          <div className="stack-sm">
            {lesson.examples.map((ex, i) => (
              <div key={i} className="example-box">
                <div className="example-en">
                  <span>{ex.en}</span>
                  <button
                    className="icon-btn"
                    onClick={() => speakText(ex.en, { lang: state.settings.ttsLang })}
                  >
                    <Volume2 size={15} />
                  </button>
                </div>
                <div className="small-text muted-text">{ex.vi}</div>
              </div>
            ))}
          </div>

          <div className="stack-md">
            <strong>Bài tập áp dụng:</strong>
            {lesson.questions.map((q, qIdx) => {
              const chosen = selectedAnswers[q.id];
              const isAnswered = chosen !== undefined;
              const isCorrect = chosen === q.correctIndex;

              return (
                <div key={q.id} className="quiz-card">
                  <p>
                    <strong>Câu {qIdx + 1}:</strong> {q.prompt}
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
                          onClick={() =>
                            handleChoose(
                              q.id,
                              oIdx,
                              q.correctIndex,
                              lesson.topicId,
                              q.prompt,
                              opt,
                              q.options[q.correctIndex]
                            )
                          }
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
