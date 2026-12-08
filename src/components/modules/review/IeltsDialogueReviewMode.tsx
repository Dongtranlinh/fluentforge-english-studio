import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  Layers,
  RefreshCw,
  Sparkles,
  Volume2,
  XCircle,
} from 'lucide-react';
import { useApp } from '../../../context/AppContext';
import { generateIeltsDialogueByAi } from '../../../lib/gemini';
import { getCardPrimaryMeaning } from '../../../lib/srs';
import { speakText } from '../../../lib/speech';
import { IeltsDialogueItem, IeltsPart, VocabCard } from '../../../types';
import { ConversationMode } from '../practice/ConversationMode';

interface IeltsDialogueReviewModeProps {
  cards: VocabCard[];
  selectedTopicId: string;
  isTodayMode?: boolean;
  todayTopicIds?: string[];
  onOpenFlashcardForCard: (topicId: string) => void;
}

export const IeltsDialogueReviewMode: React.FC<IeltsDialogueReviewModeProps> = ({
  cards,
  selectedTopicId,
  isTodayMode = false,
  todayTopicIds = [],
  onOpenFlashcardForCard,
}) => {
  const { state, setActiveTab, reviewCard, logPractice } = useApp();
  const [viewMode, setViewMode] = useState<'ielts' | 'roleplay'>('ielts');
  const [selectedPart, setSelectedPart] = useState<IeltsPart>(1);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [activeWord, setActiveWord] = useState<string | null>(null);

  // Snapshot deck & card pool on mount so answering (right/wrong) never mutates active questions
  const [lockedCards] = useState<VocabCard[]>(() => cards);
  const [lockedAllCards] = useState<VocabCard[]>(() => state.cards);

  // AI-designed IELTS dialogues cached per Part
  const [aiDialogues, setAiDialogues] = useState<Partial<Record<IeltsPart, IeltsDialogueItem>>>({});
  const [isGeneratingAi, setIsGeneratingAi] = useState(false);
  const [aiError, setAiError] = useState('');
  const requestedAutoPartsRef = useRef<Set<IeltsPart>>(new Set());

  const hasApiKey = Boolean(state.settings.geminiApiKey.trim());

  const scopedTopics = useMemo(() => {
    if (selectedTopicId !== 'all') {
      return state.topics.filter((t) => t.id === selectedTopicId);
    }
    if (isTodayMode && todayTopicIds.length > 0) {
      const set = new Set(todayTopicIds);
      return state.topics.filter((t) => set.has(t.id));
    }
    const cardTopicIds = new Set(lockedCards.map((c) => c.topicId));
    return state.topics.filter((t) => cardTopicIds.has(t.id));
  }, [selectedTopicId, isTodayMode, todayTopicIds, lockedCards, state.topics]);

  const scopedTopicTitles = useMemo(
    () => scopedTopics.map((t) => t.title),
    [scopedTopics]
  );

  const handleGenerateByAi = async (part: IeltsPart) => {
    if (!hasApiKey) {
      setAiError('Chưa có Gemini API Key. Hãy vào Cài đặt để nhập API Key trước khi dùng AI thiết kế hội thoại IELTS.');
      return;
    }
    setAiError('');
    setIsGeneratingAi(true);
    try {
      const item = await generateIeltsDialogueByAi({
        apiKey: state.settings.geminiApiKey,
        part,
        topicId: selectedTopicId !== 'all' ? selectedTopicId : scopedTopics[0]?.id ?? 'all',
        topicTitles: scopedTopicTitles,
        targetWords: lockedCards.map((c) => ({
          word: c.word,
          meaning: getCardPrimaryMeaning(c),
        })),
      });
      setAiDialogues((prev) => ({ ...prev, [part]: item }));
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'Lỗi khi gọi Gemini AI thiết kế hội thoại IELTS.');
    } finally {
      setIsGeneratingAi(false);
    }
  };

  // Auto-trigger AI generation for the active Part when Gemini API key is configured & cards exist
  useEffect(() => {
    if (
      viewMode !== 'ielts' ||
      !hasApiKey ||
      lockedCards.length === 0 ||
      aiDialogues[selectedPart] ||
      requestedAutoPartsRef.current.has(selectedPart)
    ) {
      return;
    }
    requestedAutoPartsRef.current.add(selectedPart);
    void handleGenerateByAi(selectedPart);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [viewMode, hasApiKey, selectedPart, lockedCards.length]);

  const activeItem: IeltsDialogueItem | null = useMemo(() => {
    if (aiDialogues[selectedPart]) {
      return aiDialogues[selectedPart]!;
    }
    if (!hasApiKey) {
      return null;
    }
    // Temporary placeholder while AI is generating
    return {
      id: `loading-ielts-${selectedPart}`,
      part: selectedPart,
      topicId: selectedTopicId,
      title: `Đang thiết kế IELTS Part ${selectedPart}...`,
      formatLabel: `Part ${selectedPart} (IELTS AI)`,
      passage: [],
      targetWords: lockedCards.slice(0, 8).map((c) => c.word),
      questions: [],
    };
  }, [aiDialogues, selectedPart, hasApiKey, selectedTopicId, lockedCards]);

  const highlightedCard = useMemo(() => {
    if (!activeWord) return null;
    return (
      lockedAllCards.find((c) => c.word.toLowerCase() === activeWord.toLowerCase()) ?? null
    );
  }, [activeWord, lockedAllCards]);

  const renderHighlighted = (text: string, words: string[]) => {
    if (words.length === 0) return text;
    const escaped = words.map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
    const regex = new RegExp(`(${escaped.join('|')})`, 'gi');
    const parts = text.split(regex);
    return parts.map((part, idx) => {
      const matched = words.find((w) => w.toLowerCase() === part.toLowerCase());
      if (!matched) return <React.Fragment key={idx}>{part}</React.Fragment>;
      return (
        <button
          key={idx}
          type="button"
          className="reading-highlight-word"
          onClick={() => setActiveWord(matched)}
          title="Nhấn để xem nghĩa hoặc nghe"
        >
          {part}
        </button>
      );
    });
  };

  const handleSelectOption = (
    qId: string,
    chosenIdx: number,
    correctIdx: number,
    questionText: string,
    chosenText: string,
    correctText: string
  ) => {
    if (answers[qId] !== undefined || !activeItem) return;
    setAnswers((prev) => ({ ...prev, [qId]: chosenIdx }));
    const isCorrect = chosenIdx === correctIdx;

    const matchedCard = lockedAllCards.find((c) =>
      questionText.toLowerCase().includes(c.word.toLowerCase())
    );
    if (matchedCard) {
      reviewCard(matchedCard.id, isCorrect ? 4 : 1, 15);
    }

    logPractice(
      'conversation',
      1,
      activeItem.topicId === 'all' ? scopedTopics[0]?.id : activeItem.topicId,
      isCorrect ? 100 : 0,
      {
        cardId: matchedCard?.id,
        isCorrect,
        durationSec: 20,
        mistake: !isCorrect
          ? {
              target: correctText,
              attempt: chosenText,
              reason: `Hội thoại IELTS Part ${selectedPart}`,
              cardId: matchedCard?.id,
              topicId: activeItem.topicId === 'all' ? scopedTopics[0]?.id : activeItem.topicId,
            }
          : undefined,
      }
    );
  };

  return (
    <div className="stack-md">
      <div className="toolbar-row">
        <div className="segmented">
          <button
            className={viewMode === 'ielts' ? 'active' : ''}
            onClick={() => setViewMode('ielts')}
          >
            Hội thoại IELTS do AI thiết kế (Part 1, 2, 3)
          </button>
          <button
            className={viewMode === 'roleplay' ? 'active' : ''}
            onClick={() => setViewMode('roleplay')}
          >
            Kịch bản &amp; Roleplay AI
          </button>
        </div>

        {scopedTopicTitles.length > 0 && (
          <span className="pill pill-soft">
            Chủ đề đồng bộ: {scopedTopicTitles.join(', ')}
          </span>
        )}
      </div>

      {viewMode === 'roleplay' ? (
        <ConversationMode
          topicId={selectedTopicId}
          allowedTopicIds={isTodayMode ? todayTopicIds : undefined}
          topicTitleOverride={scopedTopicTitles.join(', ')}
          targetWordsOverride={lockedCards.map((c) => c.word)}
        />
      ) : (
        <div className="card stack-md">
          <div className="card-header">
            <div>
              <span className="pill pill-blue">
                <BookOpen size={13} />{' '}
                {activeItem?.formatLabel ?? `Part ${selectedPart} — Hội thoại chuẩn IELTS (AI)`}
              </span>
              <h3>
                {activeItem?.title ??
                  `Tự thiết kế Hội thoại IELTS Part ${selectedPart}${
                    scopedTopicTitles.length > 0 ? ` — ${scopedTopicTitles.join(', ')}` : ''
                  }`}
              </h3>
            </div>

            <div className="toolbar-group">
              <div className="segmented">
                {([1, 2, 3] as IeltsPart[]).map((part) => (
                  <button
                    key={part}
                    className={selectedPart === part ? 'active' : ''}
                    onClick={() => {
                      setSelectedPart(part);
                      setActiveWord(null);
                    }}
                  >
                    Part {part}
                  </button>
                ))}
              </div>

              <button
                type="button"
                className="btn btn-primary btn-sm"
                disabled={isGeneratingAi || !hasApiKey || lockedCards.length === 0}
                onClick={() => handleGenerateByAi(selectedPart)}
              >
                {aiDialogues[selectedPart] ? (
                  <>
                    <RefreshCw size={14} /> AI tạo bài mới
                  </>
                ) : (
                  <>
                    <Sparkles size={14} /> AI thiết kế IELTS
                  </>
                )}
              </button>
            </div>
          </div>

          {!hasApiKey && (
            <div className="feedback-box is-warning">
              <AlertTriangle size={18} />
              <div style={{ flex: 1 }}>
                <strong>Chưa có Gemini API Key!</strong> Chức năng{' '}
                <strong>Hội thoại IELTS do AI tự thiết kế</strong> cần Gemini API Key để tạo đề &amp;
                đoạn hội thoại Part 1/2/3 đúng theo chủ đề và từ vựng của phiên học hôm nay.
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

          {lockedCards.length === 0 && (
            <div className="empty-box">
              <p className="muted-text">
                {isTodayMode
                  ? 'Không có từ vựng nào trong Phiên hôm nay để AI thiết kế hội thoại IELTS.'
                  : 'Chưa có từ vựng trong chủ đề đang chọn để AI thiết kế hội thoại IELTS.'}
              </p>
            </div>
          )}

          {aiError && <div className="feedback-box is-error">{aiError}</div>}

          {isGeneratingAi && (
            <div className="context-banner">
              <Sparkles size={15} style={{ display: 'inline', verticalAlign: '-2px' }} />{' '}
              <strong>AI đang thiết kế bài hội thoại chuẩn IELTS Part {selectedPart}</strong> lồng
              ghép {lockedCards.slice(0, 10).map((c) => c.word).join(', ')}...
            </div>
          )}

          {hasApiKey && activeItem && activeItem.passage.length > 0 && !isGeneratingAi && (
            <>
              <div className="toolbar-row">
                <span className="small-text muted-text">
                  Đọc kỹ đoạn hội thoại/bài nói IELTS AI vừa thiết kế và trả lời câu hỏi bên dưới
                  (nhấn vào từ tô vàng để xem nghĩa &amp; nghe).
                </span>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() =>
                    speakText(activeItem.passage.join(' '), {
                      lang: state.settings.ttsLang,
                      rate: state.settings.ttsRate,
                    })
                  }
                >
                  <Volume2 size={15} /> Nghe cả đoạn
                </button>
              </div>

              <div className="reading-body">
                {activeItem.passage.map((para, idx) => (
                  <p key={idx}>{renderHighlighted(para, activeItem.targetWords)}</p>
                ))}
              </div>

              {activeWord && (
                <div className="mini-vocab-popover">
                  <div>
                    <strong>{highlightedCard?.word ?? activeWord}</strong>{' '}
                    {highlightedCard?.phonetic && (
                      <span className="muted-text small-text">{highlightedCard.phonetic}</span>
                    )}
                    <div>
                      {highlightedCard
                        ? getCardPrimaryMeaning(highlightedCard)
                        : 'Từ vựng trọng tâm trong bài IELTS'}
                    </div>
                  </div>
                  <div className="toolbar-group">
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      onClick={() =>
                        speakText(highlightedCard?.word ?? activeWord, {
                          lang: state.settings.ttsLang,
                        })
                      }
                    >
                      <Volume2 size={14} /> Nghe
                    </button>
                    {highlightedCard && (
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => onOpenFlashcardForCard(highlightedCard.topicId)}
                      >
                        <Layers size={14} /> Flashcard
                      </button>
                    )}
                  </div>
                </div>
              )}

              {activeItem.questions.length > 0 && (
                <div className="stack-md">
                  <strong>Câu hỏi kiểm tra theo bài IELTS:</strong>
                  {activeItem.questions.map((q, qIdx) => {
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
                                onClick={() =>
                                  handleSelectOption(
                                    q.id,
                                    oIdx,
                                    q.correctIndex,
                                    q.question,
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
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
};
