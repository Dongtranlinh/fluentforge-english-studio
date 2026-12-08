import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  RefreshCw,
  Sparkles,
  Volume2,
  XCircle,
} from 'lucide-react';
import { useApp } from '../../../context/AppContext';
import { generateReadingPassageByAi } from '../../../lib/gemini';
import { getCardPrimaryMeaning } from '../../../lib/srs';
import { speakText } from '../../../lib/speech';
import { VocabCard } from '../../../types';

interface ReadingModeProps {
  topicId: string;
  allowedTopicIds?: string[];
  cardsOverride?: VocabCard[];
  isTodayMode?: boolean;
}

export const ReadingMode: React.FC<ReadingModeProps> = ({
  topicId,
  allowedTopicIds,
  cardsOverride,
  isTodayMode = false,
}) => {
  const { state, setActiveTab, addReadingPassage, logPractice } = useApp();
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [activeWord, setActiveWord] = useState<string | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [aiError, setAiError] = useState('');
  const autoRequestedRef = useRef<string>('');

  const hasApiKey = Boolean(state.settings.geminiApiKey.trim());

  const targetTopicIds = useMemo(() => {
    if (topicId !== 'all') return [topicId];
    if (allowedTopicIds && allowedTopicIds.length > 0) return allowedTopicIds;
    if (cardsOverride && cardsOverride.length > 0) {
      return Array.from(new Set(cardsOverride.map((c) => c.topicId)));
    }
    return [];
  }, [topicId, allowedTopicIds, cardsOverride]);

  const targetTopicTitles = useMemo(
    () =>
      targetTopicIds
        .map((id) => state.topics.find((t) => t.id === id)?.title)
        .filter((t): t is string => Boolean(t)),
    [targetTopicIds, state.topics]
  );

  const targetCards = useMemo(() => {
    if (cardsOverride) return cardsOverride;
    if (targetTopicIds.length === 0) return state.cards;
    const set = new Set(targetTopicIds);
    return state.cards.filter((c) => set.has(c.topicId));
  }, [cardsOverride, targetTopicIds, state.cards]);

  // Strict topic synchronization: NEVER silently fall back to passages from other topics!
  const passages = useMemo(() => {
    const allowedSet = targetTopicIds.length > 0 ? new Set(targetTopicIds) : null;
    if (topicId !== 'all') {
      return state.readingPassages.filter((r) => r.topicId === topicId);
    }
    if (allowedSet) {
      return state.readingPassages.filter((r) => allowedSet.has(r.topicId));
    }
    return isTodayMode ? [] : state.readingPassages;
  }, [state.readingPassages, topicId, targetTopicIds, isTodayMode]);

  const primaryTopicId = targetTopicIds[0] ?? state.topics[0]?.id ?? 'topic-daily-tech';
  const topicLabel = targetTopicTitles.join(', ') || 'Chủ đề đang học';
  const scopeSig = `${topicId}|${targetTopicIds.join(',')}`;

  const handleGeneratePassage = async () => {
    if (!hasApiKey) {
      setAiError(
        'Chưa có Gemini API Key. Hãy nhập Key trong Cài đặt để AI tự động tạo bài Đọc hiểu trắc nghiệm.'
      );
      return;
    }
    setAiError('');
    setIsGenerating(true);
    try {
      const created = await generateReadingPassageByAi({
        apiKey: state.settings.geminiApiKey,
        topicId: primaryTopicId,
        topicTitle: topicLabel,
        targetWords: targetCards.map((c) => ({
          word: c.word,
          meaning: getCardPrimaryMeaning(c),
        })),
      });
      addReadingPassage(created);
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'Lỗi khi AI tạo bài đọc hiểu.');
    } finally {
      setIsGenerating(false);
    }
  };

  useEffect(() => {
    if (
      passages.length === 0 &&
      hasApiKey &&
      targetCards.length > 0 &&
      autoRequestedRef.current !== scopeSig
    ) {
      autoRequestedRef.current = scopeSig;
      void handleGeneratePassage();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [passages.length, hasApiKey, scopeSig, targetCards.length]);

  const selectedCard = useMemo(() => {
    if (!activeWord) return null;
    return (
      targetCards.find((c) => c.word.toLowerCase() === activeWord.toLowerCase()) ??
      state.cards.find((c) => c.word.toLowerCase() === activeWord.toLowerCase()) ??
      null
    );
  }, [activeWord, targetCards, state.cards]);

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
      {/* Header Sync & AI Auto-Generate Bar */}
      <div className="card toolbar-row">
        <div className="stack-sm">
          <div className="toolbar-group">
            <span className="pill pill-blue">
              <BookOpen size={13} /> Đọc hiểu trắc nghiệm
            </span>
            {targetTopicTitles.length > 0 && (
              <span className="pill pill-soft">Đồng bộ chủ đề: {topicLabel}</span>
            )}
          </div>
        </div>

        <button
          type="button"
          className="btn btn-primary btn-sm"
          disabled={isGenerating || !hasApiKey || targetCards.length === 0}
          onClick={handleGeneratePassage}
        >
          {passages.length > 0 ? (
            <>
              <RefreshCw size={14} /> AI tạo bài đọc mới
            </>
          ) : (
            <>
              <Sparkles size={14} /> AI tự động tạo bài
            </>
          )}
        </button>
      </div>

      {!hasApiKey && (
        <div className="feedback-box is-warning">
          <AlertTriangle size={18} />
          <div style={{ flex: 1 }}>
            <strong>Chưa có Gemini API Key!</strong> Cần API Key để AI tự động tạo bài{' '}
            <strong>Đọc hiểu trắc nghiệm</strong> đồng bộ đúng với chủ đề{' '}
            <strong>{topicLabel}</strong>.
          </div>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={() => setActiveTab('settings')}
          >
            Nhập API Key ở Cài đặt
          </button>
        </div>
      )}

      {aiError && <div className="feedback-box is-error">{aiError}</div>}

      {isGenerating && (
        <div className="context-banner">
          <Sparkles size={15} style={{ display: 'inline', verticalAlign: '-2px' }} />{' '}
          <strong>AI đang tự động tạo bài đọc hiểu trắc nghiệm</strong> cho chủ đề{' '}
          <strong>{topicLabel}</strong>...
        </div>
      )}

      {passages.length === 0 && !isGenerating ? (
        <div className="card empty-box">
          <p className="muted-text">
            {targetCards.length === 0
              ? 'Chủ đề / Phiên này chưa có từ vựng để tạo bài Đọc hiểu trắc nghiệm.'
              : `Chủ đề "${topicLabel}" chưa có bài Đọc hiểu trắc nghiệm mẫu.${
                  hasApiKey
                    ? ' Nhấn "AI tự động tạo bài" ở trên để tạo ngay.'
                    : ' Hãy nhập Gemini API Key trong Cài đặt để tự động tạo.'
                }`}
          </p>
        </div>
      ) : (
        passages.map((passage) => {
          const passageTopic = state.topics.find((t) => t.id === passage.topicId);
          return (
            <div key={passage.id} className="card stack-md">
              <div className="card-header">
                <div>
                  <div className="toolbar-group">
                    <span className="pill pill-soft">
                      <BookOpen size={13} /> Đọc hiểu • Level {passage.level}
                    </span>
                    {passageTopic && (
                      <span className="pill pill-blue">{passageTopic.title}</span>
                    )}
                  </div>
                  <h3>{passage.title}</h3>
                </div>
                <button
                  type="button"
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
                    <div>
                      {selectedCard
                        ? getCardPrimaryMeaning(selectedCard)
                        : 'Từ trọng tâm trong bài đọc'}
                    </div>
                  </div>
                  <button
                    type="button"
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
                              type="button"
                              disabled={isAnswered}
                              className={cls}
                              onClick={() => {
                                if (isAnswered) return;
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
          );
        })
      )}
    </div>
  );
};
