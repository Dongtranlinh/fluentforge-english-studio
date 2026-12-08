import React, { useMemo, useState } from 'react';
import { BookOpen, CheckCircle2, Layers, Volume2, XCircle } from 'lucide-react';
import { useApp } from '../../../context/AppContext';
import { speakText } from '../../../lib/speech';
import { IeltsDialogueItem, IeltsPart, VocabCard } from '../../../types';
import { ConversationMode } from '../practice/ConversationMode';

interface IeltsDialogueReviewModeProps {
  cards: VocabCard[];
  selectedTopicId: string;
  onOpenFlashcardForCard: (topicId: string) => void;
}

export const IeltsDialogueReviewMode: React.FC<IeltsDialogueReviewModeProps> = ({
  cards,
  selectedTopicId,
  onOpenFlashcardForCard,
}) => {
  const { state, reviewCard, logPractice } = useApp();
  const [viewMode, setViewMode] = useState<'ielts' | 'roleplay'>('ielts');
  const [selectedPart, setSelectedPart] = useState<IeltsPart>(1);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [activeWord, setActiveWord] = useState<string | null>(null);

  // Build fallback dynamic IELTS-style passage if no preset matches active topic/part
  const activeItem: IeltsDialogueItem = useMemo(() => {
    const matchingTopic = state.ieltsDialogues.find(
      (d) =>
        d.part === selectedPart &&
        (selectedTopicId === 'all' || d.topicId === selectedTopicId)
    );
    if (matchingTopic) return matchingTopic;

    const anyForPart = state.ieltsDialogues.find((d) => d.part === selectedPart);
    if (cards.length >= 2 && selectedTopicId !== 'all') {
      const topic = state.topics.find((t) => t.id === selectedTopicId);
      const focusCards = cards.slice(0, 4);
      const partHeaders: Record<IeltsPart, string> = {
        1: 'Part 1 — Hội thoại ngắn đời sống (IELTS Format)',
        2: 'Part 2 — Đoạn độc thoại mô tả (IELTS Format)',
        3: 'Part 3 — Thảo luận phân tích chuyên sâu (IELTS Format)',
      };
      const lines =
        selectedPart === 1
          ? [
              `Examiner: Let's talk about "${topic?.title ?? 'your current topic'}". Can you share a practical situation?`,
              `Candidate: ${focusCards
                .map((c) => c.example || `We often use ${c.word} in daily communication.`)
                .join(' ')}`,
            ]
          : selectedPart === 2
            ? [
                `Topic Cue Card: Describe an experience related to ${topic?.title ?? 'this topic'}.`,
                focusCards
                  .map((c) => c.example || `One key idea is "${c.word}", which means ${c.meaning}.`)
                  .join(' '),
              ]
            : [
                `Interviewer: Looking deeper at ${topic?.title ?? 'this issue'}, what principles matter most?`,
                `Expert: ${focusCards
                  .map((c) => c.example || `Understanding "${c.word}" helps clarify the core point.`)
                  .join(' ')}`,
              ];

      const questions = focusCards.map((c) => {
        const wrong = state.cards
          .filter((other) => other.id !== c.id)
          .slice(0, 2)
          .map((o) => o.meaning);
        const options = [c.meaning, ...wrong];
        return {
          id: `dyn-iq-${c.id}-${selectedPart}`,
          question: `Trong đoạn văn Part ${selectedPart} trên, từ/cụm "${c.word}" có nghĩa nào đúng nhất?`,
          options,
          correctIndex: 0,
          explanation: `"${c.word}" (${c.phonetic || c.partOfSpeech}): ${c.meaning}.`,
        };
      });

      return {
        id: `dyn-ielts-${selectedTopicId}-${selectedPart}`,
        part: selectedPart,
        topicId: selectedTopicId,
        title: `${partHeaders[selectedPart]} — ${topic?.title ?? 'Chủ đề đang ôn'}`,
        formatLabel: partHeaders[selectedPart],
        passage: lines,
        targetWords: focusCards.map((c) => c.word),
        questions,
      };
    }

    return (
      anyForPart ??
      state.ieltsDialogues[0] ?? {
        id: 'empty-ielts',
        part: selectedPart,
        topicId: 'all',
        title: 'Hội thoại IELTS Reading / Speaking',
        formatLabel: `Part ${selectedPart}`,
        passage: ['Chưa có dữ liệu cho phần này.'],
        targetWords: [],
        questions: [],
      }
    );
  }, [state.ieltsDialogues, state.topics, state.cards, selectedPart, selectedTopicId, cards]);

  const highlightedCard = useMemo(() => {
    if (!activeWord) return null;
    return (
      state.cards.find((c) => c.word.toLowerCase() === activeWord.toLowerCase()) ?? null
    );
  }, [activeWord, state.cards]);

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
    setAnswers((prev) => ({ ...prev, [qId]: chosenIdx }));
    const isCorrect = chosenIdx === correctIdx;

    // Connect back to matching SRS card if question mentions one of targetWords
    const matchedCard = state.cards.find((c) =>
      questionText.toLowerCase().includes(c.word.toLowerCase())
    );
    if (matchedCard) {
      reviewCard(matchedCard.id, isCorrect ? 4 : 1, 15);
    }

    logPractice('conversation', 1, activeItem.topicId === 'all' ? undefined : activeItem.topicId, isCorrect ? 100 : 0, {
      cardId: matchedCard?.id,
      isCorrect,
      durationSec: 20,
      mistake: !isCorrect
        ? {
            target: correctText,
            attempt: chosenText,
            reason: `Hội thoại IELTS Part ${selectedPart}`,
            cardId: matchedCard?.id,
            topicId: activeItem.topicId === 'all' ? undefined : activeItem.topicId,
          }
        : undefined,
    });
  };

  return (
    <div className="stack-md">
      <div className="toolbar-row">
        <div className="segmented">
          <button
            className={viewMode === 'ielts' ? 'active' : ''}
            onClick={() => setViewMode('ielts')}
          >
            Hội thoại IELTS (Part 1, 2, 3)
          </button>
          <button
            className={viewMode === 'roleplay' ? 'active' : ''}
            onClick={() => setViewMode('roleplay')}
          >
            Kịch bản &amp; Roleplay AI
          </button>
        </div>
      </div>

      {viewMode === 'roleplay' ? (
        <ConversationMode topicId={selectedTopicId} />
      ) : (
        <div className="card stack-md">
      <div className="card-header">
        <div>
          <span className="pill pill-blue">
            <BookOpen size={13} /> {activeItem.formatLabel}
          </span>
          <h3>{activeItem.title}</h3>
        </div>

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
      </div>

      <div className="toolbar-row">
        <span className="small-text muted-text">
          Đọc kỹ đoạn hội thoại/bài đọc và chọn đáp án đúng cho từ vựng liên quan (nhấn vào từ tô
          vàng để nghe).
        </span>
        <button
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
            <div>{highlightedCard?.meaning ?? 'Từ vựng trong đoạn IELTS'}</div>
          </div>
          <div className="toolbar-group">
            <button
              className="btn btn-ghost btn-sm"
              onClick={() =>
                speakText(highlightedCard?.word ?? activeWord, { lang: state.settings.ttsLang })
              }
            >
              <Volume2 size={14} /> Nghe
            </button>
            {highlightedCard && (
              <button
                className="btn btn-secondary btn-sm"
                onClick={() => onOpenFlashcardForCard(highlightedCard.topicId)}
              >
                <Layers size={14} /> Flashcard
              </button>
            )}
          </div>
        </div>
      )}

      <div className="stack-md">
        <strong>Câu hỏi từ vựng theo bài đọc:</strong>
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
        </div>
      )}
    </div>
  );
};
