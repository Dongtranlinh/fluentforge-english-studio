import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  CheckSquare,
  Headphones,
  Layers,
  MessageSquare,
  Mic,
  PenTool,
  RotateCcw,
  SkipForward,
  Trophy,
  Volume2,
  XCircle,
} from 'lucide-react';
import { useApp } from '../../../context/AppContext';
import { getCardPrimaryMeaning } from '../../../lib/srs';
import { normalizeEnglishText, speakText } from '../../../lib/speech';
import { VocabCard } from '../../../types';
import { SpeakingMode } from '../practice/SpeakingMode';
import { DictationReviewMode } from './DictationReviewMode';
import { GrammarReviewMode } from './GrammarReviewMode';
import { IeltsDialogueReviewMode } from './IeltsDialogueReviewMode';
import { ReadingClozeReviewMode } from './ReadingClozeReviewMode';
import { TestQuizReviewMode } from './TestQuizReviewMode';

type CombinedStageId =
  | 'vocab-drill'
  | 'grammar'
  | 'dictation'
  | 'speaking'
  | 'reading'
  | 'ielts'
  | 'test';

interface CombinedStageMeta {
  id: CombinedStageId;
  label: string;
  icon: React.ReactNode;
  available: boolean;
  unavailableReason?: string;
}

interface CombinedReviewModeProps {
  cards: VocabCard[];
  allPoolCards: VocabCard[];
  selectedTopicId?: string;
  todayTopicIds?: string[];
  scopeKey?: string;
  isTodayMode?: boolean;
  onOpenFlashcardForCard: (topicId: string) => void;
}

export const CombinedReviewMode: React.FC<CombinedReviewModeProps> = ({
  cards,
  allPoolCards,
  selectedTopicId = 'all',
  todayTopicIds = [],
  scopeKey,
  isTodayMode = false,
  onOpenFlashcardForCard,
}) => {
  const { state, reviewCard, logPractice } = useApp();
  const [lockedCards] = useState<VocabCard[]>(() => cards);
  const [lockedPool] = useState<VocabCard[]>(() =>
    allPoolCards.length >= 4 ? allPoolCards : state.cards
  );

  const hasApiKey = Boolean(state.settings.geminiApiKey.trim());

  const activeTopicIds = useMemo(() => {
    if (selectedTopicId !== 'all') return [selectedTopicId];
    if (isTodayMode && todayTopicIds.length > 0) return todayTopicIds;
    return Array.from(new Set(lockedCards.map((c) => c.topicId)));
  }, [selectedTopicId, isTodayMode, todayTopicIds, lockedCards]);

  const hasTopicReading = useMemo(() => {
    const set = new Set(activeTopicIds);
    const hasCloze = state.customClozeItems.some((c) => set.has(c.topicId));
    const hasPassage = state.readingPassages.some((r) => set.has(r.topicId));
    return hasCloze || hasPassage || hasApiKey;
  }, [activeTopicIds, state.customClozeItems, state.readingPassages, hasApiKey]);

  const stages: CombinedStageMeta[] = useMemo(
    () => [
      {
        id: 'vocab-drill',
        label: '1. Nhớ từ nhanh',
        icon: <Layers size={14} />,
        available: lockedCards.length > 0,
        unavailableReason: 'Không có thẻ',
      },
      {
        id: 'grammar',
        label: '2. Dịch câu',
        icon: <PenTool size={14} />,
        available: lockedCards.length > 0,
        unavailableReason: 'Không có thẻ',
      },
      {
        id: 'dictation',
        label: '3. Nghe Chép',
        icon: <Headphones size={14} />,
        available: lockedCards.length > 0,
        unavailableReason: 'Không có thẻ',
      },
      {
        id: 'speaking',
        label: '4. Speaking',
        icon: <Mic size={14} />,
        available: lockedCards.length > 0,
        unavailableReason: 'Không có thẻ',
      },
      {
        id: 'reading',
        label: '5. Đọc hiểu',
        icon: <BookOpen size={14} />,
        available: lockedCards.length > 0 && hasTopicReading,
        unavailableReason: 'Chưa có bài đọc / chưa có API Key',
      },
      {
        id: 'ielts',
        label: '6. Hội thoại IELTS',
        icon: <MessageSquare size={14} />,
        available: lockedCards.length > 0 && hasApiKey,
        unavailableReason: 'Chưa có Gemini API Key',
      },
      {
        id: 'test',
        label: '7. Test / Game',
        icon: <CheckSquare size={14} />,
        available: lockedCards.length >= 2,
        unavailableReason: 'Cần ít nhất 2 thẻ',
      },
    ],
    [lockedCards.length, hasTopicReading, hasApiKey]
  );

  const firstAvailableIdx = stages.findIndex((s) => s.available);
  const [stageIdx, setStageIdx] = useState<number>(firstAvailableIdx >= 0 ? firstAvailableIdx : 0);
  const [completedStages, setCompletedStages] = useState<Set<CombinedStageId>>(new Set());
  const [skippedStages, setSkippedStages] = useState<Set<CombinedStageId>>(new Set());
  const [finishedAll, setFinishedAll] = useState(false);

  // Stage 1: Quick multi-method vocab drill state (locked options)
  const [drillItems] = useState(() =>
    lockedCards.slice(0, 6).map((card, idx) => {
      const othersPool = lockedPool.filter((c) => c.id !== card.id);
      const distractors: VocabCard[] = [];
      for (let k = 0; k < Math.min(3, othersPool.length); k += 1) {
        distractors.push(othersPool[(idx * 3 + k) % othersPool.length]);
      }
      const options = [card, ...distractors].sort((a, b) =>
        getCardPrimaryMeaning(a).localeCompare(getCardPrimaryMeaning(b))
      );
      const mode: 'mcq' | 'translate' = idx % 2 === 0 ? 'mcq' : 'translate';
      return { card, options, mode };
    })
  );
  const [drillCursor, setDrillCursor] = useState(0);
  const [drillTyped, setDrillTyped] = useState('');
  const [drillPickedId, setDrillPickedId] = useState<string | null>(null);
  const [drillStatus, setDrillStatus] = useState<'idle' | 'correct' | 'wrong'>('idle');

  if (lockedCards.length === 0) {
    return (
      <div className="card empty-box">
        <p className="muted-text">
          {isTodayMode
            ? 'Không còn thẻ nào trong Phiên hôm nay để luyện Kết hợp.'
            : 'Không có thẻ nào trong phạm vi đang chọn để luyện Kết hợp.'}
        </p>
      </div>
    );
  }

  const findNextAvailableIdx = (fromIdx: number): number => {
    for (let i = fromIdx + 1; i < stages.length; i += 1) {
      if (stages[i].available) return i;
    }
    return -1;
  };

  const findPrevAvailableIdx = (fromIdx: number): number => {
    for (let i = fromIdx - 1; i >= 0; i -= 1) {
      if (stages[i].available) return i;
    }
    return -1;
  };

  const currentStage = stages[stageIdx];

  const advanceStage = (kind: 'complete' | 'skip') => {
    if (!currentStage) return;
    if (kind === 'complete') {
      setCompletedStages((prev) => new Set(prev).add(currentStage.id));
    } else {
      setSkippedStages((prev) => new Set(prev).add(currentStage.id));
    }
    const nextIdx = findNextAvailableIdx(stageIdx);
    if (nextIdx === -1) {
      setFinishedAll(true);
    } else {
      setStageIdx(nextIdx);
    }
  };

  const restartPipeline = () => {
    setFinishedAll(false);
    setCompletedStages(new Set());
    setSkippedStages(new Set());
    setStageIdx(firstAvailableIdx >= 0 ? firstAvailableIdx : 0);
    setDrillCursor(0);
    setDrillTyped('');
    setDrillPickedId(null);
    setDrillStatus('idle');
  };

  const activeDrill = drillItems[drillCursor % Math.max(drillItems.length, 1)] ?? null;

  const handleDrillPick = (chosen: VocabCard) => {
    if (!activeDrill || drillStatus !== 'idle') return;
    setDrillPickedId(chosen.id);
    const ok = chosen.id === activeDrill.card.id;
    setDrillStatus(ok ? 'correct' : 'wrong');
    reviewCard(activeDrill.card.id, ok ? 4 : 1, 10);
    logPractice('learn', 1, activeDrill.card.topicId, ok ? 100 : 0, {
      cardId: activeDrill.card.id,
      isCorrect: ok,
      durationSec: 10,
      mistake: !ok
        ? {
            target: activeDrill.card.word,
            attempt: getCardPrimaryMeaning(chosen),
            reason: 'Kết hợp (Nhớ từ nhanh)',
            cardId: activeDrill.card.id,
            topicId: activeDrill.card.topicId,
          }
        : undefined,
    });
  };

  const handleDrillTranslate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeDrill || drillStatus !== 'idle' || !drillTyped.trim()) return;
    const ok = normalizeEnglishText(drillTyped) === normalizeEnglishText(activeDrill.card.word);
    setDrillStatus(ok ? 'correct' : 'wrong');
    reviewCard(activeDrill.card.id, ok ? 4 : 1, 12);
    logPractice('learn', 1, activeDrill.card.topicId, ok ? 100 : 0, {
      cardId: activeDrill.card.id,
      isCorrect: ok,
      durationSec: 12,
      mistake: !ok
        ? {
            target: activeDrill.card.word,
            attempt: drillTyped.trim(),
            reason: 'Kết hợp (Dịch Việt → Anh)',
            cardId: activeDrill.card.id,
            topicId: activeDrill.card.topicId,
          }
        : undefined,
    });
  };

  const nextDrillCard = () => {
    if (drillCursor + 1 >= drillItems.length) {
      advanceStage('complete');
      return;
    }
    setDrillCursor((c) => c + 1);
    setDrillTyped('');
    setDrillPickedId(null);
    setDrillStatus('idle');
  };

  return (
    <div className="stack-md">
      {/* Unified Pipeline Stepper Bar */}
      <div className="card stack-sm">
        <div className="toolbar-row">
          <div>
            <strong>Chế độ Kết hợp toàn diện (Tất cả kỹ năng)</strong>
            <div className="small-text muted-text">
              Đi lần lượt các kỹ năng cho {lockedCards.length} thẻ đang chọn — mục nào thiếu dữ liệu
              được tự động bỏ qua và bạn có thể bấm Bỏ qua bất cứ lúc nào.
            </div>
          </div>
          {!finishedAll && (
            <div className="toolbar-group">
              {findPrevAvailableIdx(stageIdx) !== -1 && (
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() => setStageIdx(findPrevAvailableIdx(stageIdx))}
                >
                  <ArrowLeft size={14} /> Bước trước
                </button>
              )}
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => advanceStage('skip')}
              >
                <SkipForward size={14} /> Bỏ qua bước này
              </button>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => advanceStage('complete')}
              >
                Xong bước này <ArrowRight size={14} />
              </button>
            </div>
          )}
        </div>

        <div className="combined-stepper-row">
          {stages.map((st, idx) => {
            const isCurrent = !finishedAll && idx === stageIdx;
            const isDone = completedStages.has(st.id);
            const isSkipped = !st.available || skippedStages.has(st.id);
            return (
              <button
                key={st.id}
                type="button"
                disabled={!st.available}
                title={st.available ? st.label : `${st.label}: Tự bỏ qua (${st.unavailableReason})`}
                className={`combined-step-chip ${isCurrent ? 'is-current' : ''} ${
                  isDone ? 'is-done' : ''
                } ${!st.available ? 'is-unavailable' : isSkipped ? 'is-skipped' : ''}`}
                onClick={() => {
                  setFinishedAll(false);
                  setStageIdx(idx);
                }}
              >
                {st.icon}
                <span>{st.label}</span>
                {!st.available && <span className="small-text">(Tự bỏ qua)</span>}
              </button>
            );
          })}
        </div>
      </div>

      {finishedAll ? (
        <div className="card empty-box">
          <Trophy size={38} className="accent-text-teal" />
          <h3>Bạn đã hoàn thành vòng ôn Kết hợp!</h3>
          <p className="muted-text">
            Hoàn thành {completedStages.size} chặng • Bỏ qua {skippedStages.size} chặng. Toàn bộ
            kết quả đã được cập nhật vào lịch SRS.
          </p>
          <button type="button" className="btn btn-primary" onClick={restartPipeline}>
            <RotateCcw size={15} /> Luyện lại vòng Kết hợp
          </button>
        </div>
      ) : (
        <>
          {currentStage?.id === 'vocab-drill' && activeDrill && (
            <div className="card stack-md">
              <div className="card-header">
                <div>
                  <span className="pill pill-purple">
                    Chặng 1/7 • Nhớ từ nhanh ({drillCursor + 1}/{drillItems.length})
                  </span>
                  <h3>
                    {activeDrill.mode === 'mcq'
                      ? 'Trắc nghiệm nhận diện nghĩa'
                      : 'Dịch nhanh Việt → Anh'}
                  </h3>
                </div>
                <div className="toolbar-group">
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    onClick={nextDrillCard}
                  >
                    <SkipForward size={14} /> Bỏ qua từ này
                  </button>
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    onClick={() => onOpenFlashcardForCard(activeDrill.card.topicId)}
                  >
                    <Layers size={14} /> Xem Flashcard
                  </button>
                </div>
              </div>

              {activeDrill.mode === 'mcq' ? (
                <div className="stack-md">
                  <div className="learn-prompt-box">
                    <div className="toolbar-row">
                      {activeDrill.card.partOfSpeech && (
                        <span className="pill pill-soft">{activeDrill.card.partOfSpeech}</span>
                      )}
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        onClick={() =>
                          speakText(activeDrill.card.word, {
                            lang: state.settings.ttsLang,
                            rate: state.settings.ttsRate,
                          })
                        }
                      >
                        <Volume2 size={15} /> Nghe từ
                      </button>
                    </div>
                    <div className="flashcard-word" style={{ fontSize: '2rem' }}>
                      {activeDrill.card.word}
                    </div>
                  </div>
                  <div className="quiz-options">
                    {activeDrill.options.map((opt) => {
                      let cls = 'quiz-opt';
                      if (drillStatus !== 'idle') {
                        if (opt.id === activeDrill.card.id) cls += ' is-correct';
                        else if (opt.id === drillPickedId) cls += ' is-wrong';
                      }
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          disabled={drillStatus !== 'idle'}
                          className={cls}
                          onClick={() => handleDrillPick(opt)}
                        >
                          {getCardPrimaryMeaning(opt)}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ) : (
                <form onSubmit={handleDrillTranslate} className="stack-md">
                  <div className="learn-prompt-box">
                    <span className="small-text muted-text">Dịch sang tiếng Anh:</span>
                    <div className="learn-meaning">{getCardPrimaryMeaning(activeDrill.card)}</div>
                  </div>
                  <div className="inline-input-row">
                    <input
                      placeholder="Nhập từ tiếng Anh..."
                      value={drillTyped}
                      disabled={drillStatus !== 'idle'}
                      onChange={(e) => setDrillTyped(e.target.value)}
                      autoFocus
                    />
                    {drillStatus === 'idle' && (
                      <button type="submit" className="btn btn-primary">
                        Kiểm tra
                      </button>
                    )}
                  </div>
                </form>
              )}

              {drillStatus !== 'idle' && (
                <div className="stack-sm">
                  <div
                    className={`feedback-box ${
                      drillStatus === 'correct' ? 'is-success' : 'is-error'
                    }`}
                  >
                    {drillStatus === 'correct' ? (
                      <CheckCircle2 size={18} />
                    ) : (
                      <XCircle size={18} />
                    )}
                    <div>
                      <strong>{activeDrill.card.word}</strong> —{' '}
                      {getCardPrimaryMeaning(activeDrill.card)}
                    </div>
                  </div>
                  <div className="toolbar-row">
                    <span />
                    <button type="button" className="btn btn-primary" onClick={nextDrillCard}>
                      {drillCursor + 1 >= drillItems.length
                        ? 'Sang chặng Ngữ pháp'
                        : 'Từ tiếp theo'}{' '}
                      <ArrowRight size={15} />
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {currentStage?.id === 'grammar' && (
            <GrammarReviewMode
              key={`comb-gram-${scopeKey}`}
              cards={lockedCards}
              allPoolCards={lockedPool}
              scopeKey={scopeKey}
              isTodayMode={isTodayMode}
              todayTopicIds={activeTopicIds}
              onOpenFlashcardForCard={onOpenFlashcardForCard}
            />
          )}

          {currentStage?.id === 'dictation' && (
            <DictationReviewMode
              key={`comb-dict-${scopeKey}`}
              cards={lockedCards}
              scopeKey={scopeKey}
              isTodayMode={isTodayMode}
              onOpenFlashcardForCard={onOpenFlashcardForCard}
            />
          )}

          {currentStage?.id === 'speaking' && (
            <SpeakingMode
              key={`comb-speak-${scopeKey}`}
              topicId={selectedTopicId}
              cardsOverride={lockedCards}
              isTodayMode={isTodayMode}
            />
          )}

          {currentStage?.id === 'reading' && (
            <ReadingClozeReviewMode
              key={`comb-read-${scopeKey}`}
              cards={lockedCards}
              selectedTopicId={selectedTopicId}
              isTodayMode={isTodayMode}
              todayTopicIds={activeTopicIds}
              onOpenFlashcardForCard={onOpenFlashcardForCard}
            />
          )}

          {currentStage?.id === 'ielts' && (
            <IeltsDialogueReviewMode
              key={`comb-ielts-${scopeKey}`}
              cards={lockedCards}
              selectedTopicId={selectedTopicId}
              isTodayMode={isTodayMode}
              todayTopicIds={activeTopicIds}
              onOpenFlashcardForCard={onOpenFlashcardForCard}
            />
          )}

          {currentStage?.id === 'test' && (
            <TestQuizReviewMode
              key={`comb-test-${scopeKey}`}
              cards={lockedCards}
              allPoolCards={lockedPool}
              scopeKey={scopeKey}
              isTodayMode={isTodayMode}
              onOpenFlashcardForCard={onOpenFlashcardForCard}
            />
          )}
        </>
      )}
    </div>
  );
};
