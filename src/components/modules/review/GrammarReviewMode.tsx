import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Layers,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  RotateCcw,
  SlidersHorizontal,
  Trophy,
  Volume2,
  XCircle,
} from 'lucide-react';
import { useApp } from '../../../context/AppContext';
import {
  loadPracticeUiSettings,
  playKeystrokeSound,
  playResultEffectSound,
  PracticeUiSettings,
  savePracticeUiSettings,
} from '../../../lib/soundEffects';
import { getCardPrimaryMeaning } from '../../../lib/srs';
import { normalizeEnglishText, speakText } from '../../../lib/speech';
import { VocabCard } from '../../../types';
import { PracticeSettingsModal } from '../../common/PracticeSettingsModal';
import { GrammarMode } from '../practice/GrammarMode';

type TranslateStage = 'translate-en-vi' | 'translate-vi-en' | 'sentence-fill' | 'lessons';

const STAGE_SEQUENCE: ('translate-en-vi' | 'translate-vi-en' | 'sentence-fill')[] = [
  'translate-en-vi',
  'translate-vi-en',
  'sentence-fill',
];

const STAGE_LABELS: Record<TranslateStage, string> = {
  'translate-en-vi': '1. Dịch Anh → Việt',
  'translate-vi-en': '2. Dịch Việt → Anh',
  'sentence-fill': '3. Điền câu',
  lessons: 'Bài học',
};

interface GrammarReviewModeProps {
  cards: VocabCard[];
  allPoolCards: VocabCard[];
  scopeKey?: string;
  isTodayMode?: boolean;
  todayTopicIds?: string[];
  onOpenFlashcardForCard: (topicId: string) => void;
}

function formatTimer(totalSec: number): string {
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export const GrammarReviewMode: React.FC<GrammarReviewModeProps> = ({
  cards,
  allPoolCards,
  isTodayMode = false,
  todayTopicIds = [],
  onOpenFlashcardForCard,
}) => {
  const { state, reviewCard, logPractice } = useApp();

  // Default order: Anh -> Việt, then Việt -> Anh, then Điền câu
  const [subMode, setSubMode] = useState<TranslateStage>('translate-en-vi');
  const [cursor, setCursor] = useState(0);
  const [typed, setTyped] = useState('');
  const [pickedId, setPickedId] = useState<string | null>(null);
  const [status, setStatus] = useState<'idle' | 'correct' | 'wrong'>('idle');
  const [revealedAnswer, setRevealedAnswer] = useState(false);
  const [completedAllStages, setCompletedAllStages] = useState(false);
  const [questionShownAt, setQuestionShownAt] = useState(() => Date.now());

  // Stats: Combo, Accuracy, Answered count, Timer
  const [combo, setCombo] = useState(0);
  const [bestCombo, setBestCombo] = useState(0);
  const [answeredCount, setAnsweredCount] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [timerPaused, setTimerPaused] = useState(false);

  // Practice UI Settings & Modals & Fullscreen
  const [uiSettings, setUiSettings] = useState<PracticeUiSettings>(() => loadPracticeUiSettings());
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const stageWrapRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const modifierComboUsedRef = useRef(false);

  // Snapshot active deck & distractor pool so answering never mutates active questions
  const [lockedCards] = useState<VocabCard[]>(() => cards);
  const [lockedDistractorPool] = useState<VocabCard[]>(() =>
    allPoolCards.length >= 4 ? allPoolCards : state.cards
  );

  const updateUiSettings = (next: PracticeUiSettings) => {
    setUiSettings(next);
    savePracticeUiSettings(next);
  };

  // Timer tick
  useEffect(() => {
    if (timerPaused || completedAllStages || subMode === 'lessons' || lockedCards.length === 0) {
      return;
    }
    const id = window.setInterval(() => {
      setElapsedSeconds((s) => s + 1);
    }, 1000);
    return () => window.clearInterval(id);
  }, [timerPaused, completedAllStages, subMode, lockedCards.length]);

  // Sync fullscreen state when Esc exits native fullscreen
  useEffect(() => {
    const onFsChange = () => {
      if (!document.fullscreenElement) {
        setIsFullscreen(false);
      }
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  const toggleFullscreen = async () => {
    const next = !isFullscreen;
    setIsFullscreen(next);
    try {
      if (next && stageWrapRef.current?.requestFullscreen) {
        await stageWrapRef.current.requestFullscreen();
      } else if (!next && document.fullscreenElement) {
        await document.exitFullscreen();
      }
    } catch {
      // CSS fallback (.is-practice-fullscreen) handles restricted environments cleanly
    }
  };

  const activeCards = useMemo(() => {
    if (subMode === 'sentence-fill') {
      const withEx = lockedCards.filter((c) => c.example.trim().length > 0);
      return withEx.length > 0 ? withEx : lockedCards;
    }
    return lockedCards;
  }, [lockedCards, subMode]);

  const card = activeCards[cursor % Math.max(activeCards.length, 1)] ?? null;

  const enToViOptions = useMemo(() => {
    if (!card) return [];
    const othersPool = lockedDistractorPool.filter((c) => c.id !== card.id);
    const others: VocabCard[] = [];
    for (let k = 0; k < Math.min(3, othersPool.length); k += 1) {
      others.push(othersPool[(cursor * 3 + k) % othersPool.length]);
    }
    return [card, ...others].sort((a, b) =>
      getCardPrimaryMeaning(a).localeCompare(getCardPrimaryMeaning(b))
    );
  }, [card, lockedDistractorPool, cursor]);

  const speakCurrentTarget = useCallback(
    (targetCard: VocabCard | null) => {
      if (!targetCard) return;
      const textToSpeak =
        subMode === 'sentence-fill' && targetCard.example.trim()
          ? targetCard.example
          : targetCard.word;
      speakText(textToSpeak, {
        lang: state.settings.ttsLang,
        rate: uiSettings.playbackSpeed,
      });
    },
    [subMode, state.settings.ttsLang, uiSettings.playbackSpeed]
  );

  // Auto-speak when card or step changes (when enabled)
  useEffect(() => {
    if (!uiSettings.autoSpeak || !card || completedAllStages || subMode === 'lessons') return;
    // Speak immediately on Anh->Việt & Điền câu; on Việt->Anh speak after answering or on prompt if desired
    if (subMode === 'translate-en-vi' || subMode === 'sentence-fill') {
      speakCurrentTarget(card);
    }
  }, [card, subMode, cursor, uiSettings.autoSpeak, completedAllStages, speakCurrentTarget]);

  // Auto-focus typing input in typing stages
  useEffect(() => {
    if (
      (subMode === 'translate-vi-en' || subMode === 'sentence-fill') &&
      status === 'idle' &&
      !completedAllStages &&
      !showSettingsModal
    ) {
      inputRef.current?.focus();
    }
  }, [subMode, cursor, status, completedAllStages, showSettingsModal]);

  const recordOutcome = useCallback(
    (targetCard: VocabCard, isCorrect: boolean, attemptText: string, reason: string) => {
      const elapsedSec = Math.max(2, Math.round((Date.now() - questionShownAt) / 1000));
      setStatus(isCorrect ? 'correct' : 'wrong');
      setAnsweredCount((n) => n + 1);
      if (isCorrect) {
        setCorrectCount((n) => n + 1);
        setCombo((prev) => {
          const next = prev + 1;
          setBestCombo((b) => Math.max(b, next));
          return next;
        });
      } else {
        setCombo(0);
      }

      if (uiSettings.effectSound) {
        playResultEffectSound(isCorrect);
      }
      if (uiSettings.autoSpeak && subMode === 'translate-vi-en') {
        speakText(targetCard.word, {
          lang: state.settings.ttsLang,
          rate: uiSettings.playbackSpeed,
        });
      }

      reviewCard(targetCard.id, isCorrect ? 4 : 1, elapsedSec);
      logPractice('grammar', 1, targetCard.topicId, isCorrect ? 100 : 0, {
        cardId: targetCard.id,
        isCorrect,
        durationSec: elapsedSec,
        mistake: !isCorrect
          ? {
              target:
                subMode === 'translate-en-vi'
                  ? `${targetCard.word} = ${getCardPrimaryMeaning(targetCard)}`
                  : targetCard.word,
              attempt: attemptText,
              reason,
              cardId: targetCard.id,
              topicId: targetCard.topicId,
            }
          : undefined,
      });
    },
    [
      questionShownAt,
      uiSettings.effectSound,
      uiSettings.autoSpeak,
      uiSettings.playbackSpeed,
      subMode,
      state.settings.ttsLang,
      reviewCard,
      logPractice,
    ]
  );

  const submitTyped = useCallback(() => {
    if (!card || status !== 'idle' || !typed.trim()) return;
    const isCorrect = normalizeEnglishText(typed) === normalizeEnglishText(card.word);
    const reason =
      subMode === 'sentence-fill'
        ? 'Dịch câu: Điền câu'
        : 'Dịch câu: Dịch Việt → Anh';
    recordOutcome(card, isCorrect, typed.trim(), reason);
  }, [card, status, typed, subMode, recordOutcome]);

  const pickEnToVi = useCallback(
    (chosen: VocabCard) => {
      if (!card || status !== 'idle') return;
      setPickedId(chosen.id);
      const isCorrect = chosen.id === card.id;
      recordOutcome(card, isCorrect, getCardPrimaryMeaning(chosen), 'Dịch câu: Dịch Anh → Việt');
    },
    [card, status, recordOutcome]
  );

  const resetCurrentQuestion = useCallback(() => {
    setTyped('');
    setPickedId(null);
    setStatus('idle');
    setRevealedAnswer(false);
    setQuestionShownAt(Date.now());
  }, []);

  const handleNext = useCallback(() => {
    if (activeCards.length === 0 || subMode === 'lessons') return;
    if (cursor + 1 < activeCards.length) {
      setCursor((c) => c + 1);
      resetCurrentQuestion();
      return;
    }

    // Advance along sequence: Anh->Việt -> Việt->Anh -> Điền câu
    const stageIdx = STAGE_SEQUENCE.indexOf(subMode);
    if (stageIdx !== -1 && stageIdx + 1 < STAGE_SEQUENCE.length) {
      setSubMode(STAGE_SEQUENCE[stageIdx + 1]);
      setCursor(0);
      resetCurrentQuestion();
      return;
    }

    setCompletedAllStages(true);
  }, [activeCards.length, subMode, cursor, resetCurrentQuestion]);

  const handlePrev = useCallback(() => {
    if (activeCards.length === 0 || subMode === 'lessons') return;
    if (cursor > 0) {
      setCursor((c) => c - 1);
      resetCurrentQuestion();
      return;
    }
    const stageIdx = STAGE_SEQUENCE.indexOf(subMode);
    if (stageIdx > 0) {
      setSubMode(STAGE_SEQUENCE[stageIdx - 1]);
      setCursor(Math.max(0, lockedCards.length - 1));
      resetCurrentQuestion();
    }
  }, [activeCards.length, subMode, cursor, lockedCards.length, resetCurrentQuestion]);

  const handleContinueOrCheck = useCallback(() => {
    if (subMode === 'lessons' || completedAllStages) return;
    if (status === 'idle') {
      if ((subMode === 'translate-vi-en' || subMode === 'sentence-fill') && typed.trim()) {
        submitTyped();
      } else {
        handleNext();
      }
    } else {
      handleNext();
    }
  }, [subMode, completedAllStages, status, typed, submitTyped, handleNext]);

  const handleRestartAll = () => {
    setCompletedAllStages(false);
    setSubMode('translate-en-vi');
    setCursor(0);
    setCombo(0);
    setAnsweredCount(0);
    setCorrectCount(0);
    setElapsedSeconds(0);
    setTimerPaused(false);
    resetCurrentQuestion();
  };

  // Keyboard shortcuts matching bottom shortcut dock:
  // Ctrl (tap): Phát âm | Alt (tap): Hiện đáp án | Ctrl+Alt: Làm lại | Enter: Tiếp tục/Kiểm tra | 1-4: Chọn đáp án
  useEffect(() => {
    if (subMode === 'lessons' || showSettingsModal || completedAllStages) return;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey && e.altKey) {
        modifierComboUsedRef.current = true;
        e.preventDefault();
        resetCurrentQuestion();
        return;
      }

      if (e.key !== 'Control' && e.key !== 'Alt' && (e.ctrlKey || e.altKey || e.metaKey)) {
        modifierComboUsedRef.current = true;
      }

      if (e.key === 'Enter') {
        e.preventDefault();
        handleContinueOrCheck();
        return;
      }

      if (
        subMode === 'translate-en-vi' &&
        status === 'idle' &&
        ['1', '2', '3', '4'].includes(e.key)
      ) {
        const idx = Number(e.key) - 1;
        if (enToViOptions[idx]) {
          e.preventDefault();
          pickEnToVi(enToViOptions[idx]);
        }
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      if (e.key === 'Control') {
        if (!modifierComboUsedRef.current) {
          e.preventDefault();
          speakCurrentTarget(card);
        }
        modifierComboUsedRef.current = false;
        return;
      }
      if (e.key === 'Alt') {
        if (!modifierComboUsedRef.current) {
          e.preventDefault();
          setRevealedAnswer((v) => !v);
        }
        modifierComboUsedRef.current = false;
      }
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [
    subMode,
    showSettingsModal,
    completedAllStages,
    status,
    enToViOptions,
    card,
    handleContinueOrCheck,
    resetCurrentQuestion,
    pickEnToVi,
    speakCurrentTarget,
  ]);

  if (!card && subMode !== 'lessons') {
    return (
      <div className="card empty-box">
        <p className="muted-text">
          {isTodayMode
            ? 'Không còn thẻ nào trong Phiên hôm nay để luyện Dịch câu.'
            : 'Chưa có thẻ nào để luyện Dịch câu.'}
        </p>
      </div>
    );
  }

  const accuracyPct =
    answeredCount > 0 ? Math.round((correctCount / answeredCount) * 100) : 100;

  const totalAllSteps = lockedCards.length * 2 + (lockedCards.filter((c) => c.example.trim()).length || lockedCards.length);
  const activeStageIndex = STAGE_SEQUENCE.indexOf(
    subMode === 'lessons' ? 'translate-en-vi' : subMode
  );
  const progressPct =
    activeCards.length > 0
      ? Math.min(100, Math.round(((cursor + (status !== 'idle' ? 1 : 0)) / activeCards.length) * 100))
      : 0;

  const blankSentence = card
    ? card.example
      ? card.example.replace(
          new RegExp(card.word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi'),
          '________'
        )
      : `${uiSettings.showPhoneticPos && card.partOfSpeech ? `(${card.partOfSpeech}) ` : ''}________ — ${getCardPrimaryMeaning(card)}`
    : '';

  const activeTopic = card ? state.topics.find((t) => t.id === card.topicId) : undefined;

  return (
    <div
      ref={stageWrapRef}
      className={`practice-studio-shell ${isFullscreen ? 'is-practice-fullscreen' : ''}`}
    >
      {/* Top Bar matching Reference Screenshot 1 */}
      <div className="practice-studio-topbar">
        <div className="toolbar-group">
          <span className="pill pill-blue">{activeTopic?.title ?? 'Dịch câu'}</span>
          <span className="small-text muted-text">
            {STAGE_LABELS[subMode]}
          </span>
        </div>

        {subMode !== 'lessons' && !completedAllStages && (
          <div className="practice-progress-cluster">
            <div className="practice-progress-text">
              <strong>
                Câu {cursor + 1} / {activeCards.length}
              </strong>
              <span className="muted-text small-text">Đã làm {answeredCount} câu</span>
            </div>
            <div className="practice-progress-track">
              <div className="practice-progress-fill" style={{ width: `${progressPct}%` }} />
            </div>
          </div>
        )}

        <div className="toolbar-group">
          {subMode !== 'lessons' && (
            <>
              <div className="practice-timer-pill">
                <Clock size={14} />
                <span>{formatTimer(elapsedSeconds)}</span>
              </div>
              <button
                type="button"
                className="icon-btn"
                title={timerPaused ? 'Tiếp tục đếm giờ' : 'Tạm dừng đếm giờ'}
                onClick={() => setTimerPaused((p) => !p)}
              >
                {timerPaused ? <Play size={14} /> : <Pause size={14} />}
              </button>
            </>
          )}
          <button
            type="button"
            className="icon-btn"
            title="Cài đặt luyện tập"
            onClick={() => setShowSettingsModal(true)}
          >
            <SlidersHorizontal size={15} />
          </button>
          <button
            type="button"
            className="icon-btn"
            title={isFullscreen ? 'Thoát toàn màn hình' : 'Toàn màn hình'}
            onClick={() => void toggleFullscreen()}
          >
            {isFullscreen ? <Minimize2 size={15} /> : <Maximize2 size={15} />}
          </button>
        </div>
      </div>

      {/* Main Warm Minimal Canvas */}
      <div className="practice-studio-canvas">
        {/* Top Row inside Canvas: Left Step Pills + Right COMBO & CHÍNH XÁC Circles */}
        <div className="practice-canvas-head">
          <div className="toolbar-group">
            <div className="segmented">
              {STAGE_SEQUENCE.map((st) => (
                <button
                  key={st}
                  type="button"
                  className={subMode === st ? 'active' : ''}
                  onClick={() => {
                    setCompletedAllStages(false);
                    setSubMode(st);
                    setCursor(0);
                    resetCurrentQuestion();
                  }}
                >
                  {STAGE_LABELS[st]}
                </button>
              ))}
              <button
                type="button"
                className={subMode === 'lessons' ? 'active' : ''}
                onClick={() => {
                  setCompletedAllStages(false);
                  setSubMode('lessons');
                }}
              >
                {STAGE_LABELS.lessons}
              </button>
            </div>
            {card && (
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => onOpenFlashcardForCard(card.topicId)}
              >
                <Layers size={14} /> Flashcard
              </button>
            )}
          </div>

          {subMode !== 'lessons' && (
            <div className="practice-stat-badges">
              <div className="practice-circle-stat">
                <strong>{combo}</strong>
                <span>COMBO</span>
              </div>
              <div className="practice-circle-stat">
                <strong>{accuracyPct}%</strong>
                <span>CHÍNH XÁC</span>
              </div>
            </div>
          )}
        </div>

        {subMode === 'lessons' ? (
          <div style={{ padding: '0.5rem 0' }}>
            <GrammarMode
              topicId={isTodayMode && todayTopicIds.length > 1 ? 'all' : card?.topicId ?? 'all'}
              allowedTopicIds={isTodayMode ? todayTopicIds : undefined}
            />
          </div>
        ) : completedAllStages ? (
          <div className="practice-center-stage">
            <div className="empty-box">
              <Trophy size={42} className="accent-text-teal" />
              <h2>Hoàn thành lộ trình 3 bước Dịch câu!</h2>
              <p className="muted-text">
                Bạn đã đi qua cả <strong>Dịch Anh → Việt</strong>,{' '}
                <strong>Dịch Việt → Anh</strong> và <strong>Điền câu</strong> ({totalAllSteps} lượt
                mục tiêu).
              </p>
              <div className="toolbar-group">
                <span className="pill pill-blue">Đã làm: {answeredCount} câu</span>
                <span className="pill pill-teal">Chính xác: {accuracyPct}%</span>
                <span className="pill pill-amber">Combo cao nhất: {bestCombo}</span>
                <span className="pill pill-soft">Thời gian: {formatTimer(elapsedSeconds)}</span>
              </div>
              <button type="button" className="btn btn-primary" onClick={handleRestartAll}>
                <RotateCcw size={15} /> Luyện lại từ Bước 1
              </button>
            </div>
          </div>
        ) : (
          card && (
            <>
              <div
                className="practice-center-stage"
                style={{ fontSize: `${uiSettings.fontScale}%` }}
              >
                <div className="small-text muted-text" style={{ marginBottom: '0.35rem' }}>
                  Bước {activeStageIndex + 1}/3 • {STAGE_LABELS[subMode]}
                </div>

                {/* STAGE 1: ANH -> VIỆT */}
                {subMode === 'translate-en-vi' && (
                  <div className="practice-prompt-stack">
                    {uiSettings.showPhoneticPos && card.partOfSpeech && (
                      <span className="pill pill-soft">{card.partOfSpeech}</span>
                    )}
                    <div className="practice-main-prompt">{card.word}</div>
                    {uiSettings.showPhoneticPos && card.phonetic && (
                      <div className="muted-text" style={{ fontFamily: 'var(--font-mono)' }}>
                        {card.phonetic}
                      </div>
                    )}
                    {card.example && (
                      <div className="small-text muted-text" style={{ fontStyle: 'italic' }}>
                        “{card.example}”
                      </div>
                    )}

                    <div className="quiz-options practice-mcq-box">
                      {enToViOptions.map((opt, idx) => {
                        let cls = 'quiz-opt';
                        if (status !== 'idle') {
                          if (opt.id === card.id) cls += ' is-correct';
                          else if (opt.id === pickedId) cls += ' is-wrong';
                        }
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            disabled={status !== 'idle'}
                            className={cls}
                            onClick={() => pickEnToVi(opt)}
                          >
                            <span className="muted-text" style={{ marginRight: 8 }}>
                              [{idx + 1}]
                            </span>
                            {getCardPrimaryMeaning(opt)}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* STAGE 2: VIỆT -> ANH */}
                {subMode === 'translate-vi-en' && (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      handleContinueOrCheck();
                    }}
                    className="practice-prompt-stack"
                  >
                    {uiSettings.showPhoneticPos && card.partOfSpeech && (
                      <span className="pill pill-soft">{card.partOfSpeech}</span>
                    )}
                    <div className="practice-main-prompt">{getCardPrimaryMeaning(card)}</div>
                    {card.definitionEn && card.meaning && (
                      <div className="small-text muted-text">EN: {card.definitionEn}</div>
                    )}

                    <input
                      ref={inputRef}
                      type="text"
                      className={`practice-underline-input ${
                        status === 'correct'
                          ? 'is-ok'
                          : status === 'wrong'
                            ? 'is-bad'
                            : ''
                      }`}
                      placeholder="Gõ từ / cụm từ tiếng Anh..."
                      value={typed}
                      disabled={status !== 'idle'}
                      onChange={(e) => {
                        if (uiSettings.keySound) playKeystrokeSound();
                        setTyped(e.target.value);
                      }}
                    />
                  </form>
                )}

                {/* STAGE 3: ĐIỀN CÂU */}
                {subMode === 'sentence-fill' && (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      handleContinueOrCheck();
                    }}
                    className="practice-prompt-stack"
                  >
                    {uiSettings.showPhoneticPos && card.partOfSpeech && (
                      <span className="pill pill-soft">{card.partOfSpeech}</span>
                    )}
                    <div className="practice-sentence-prompt">“{blankSentence}”</div>
                    <div className="small-text muted-text">
                      Gợi ý nghĩa: {card.exampleTranslation || getCardPrimaryMeaning(card)}
                    </div>

                    <input
                      ref={inputRef}
                      type="text"
                      className={`practice-underline-input ${
                        status === 'correct'
                          ? 'is-ok'
                          : status === 'wrong'
                            ? 'is-bad'
                            : ''
                      }`}
                      placeholder="Điền từ tiếng Anh còn thiếu..."
                      value={typed}
                      disabled={status !== 'idle'}
                      onChange={(e) => {
                        if (uiSettings.keySound) playKeystrokeSound();
                        setTyped(e.target.value);
                      }}
                    />
                  </form>
                )}

                {/* Reveal Answer Hint */}
                {revealedAnswer && status === 'idle' && (
                  <div className="feedback-box is-warning" style={{ marginTop: '0.85rem' }}>
                    <span>
                      Đáp án gợi ý: <strong>{card.word}</strong>
                      {uiSettings.showPhoneticPos && card.phonetic ? ` (${card.phonetic})` : ''} —{' '}
                      {getCardPrimaryMeaning(card)}
                    </span>
                  </div>
                )}

                {/* Result Feedback */}
                {status !== 'idle' && (
                  <div
                    className={`feedback-box ${
                      status === 'correct' ? 'is-success' : 'is-error'
                    }`}
                    style={{ marginTop: '0.85rem' }}
                  >
                    {status === 'correct' ? <CheckCircle2 size={18} /> : <XCircle size={18} />}
                    <div>
                      {status === 'correct' ? 'Chính xác! ' : 'Chưa đúng. '}
                      <strong>{card.word}</strong>
                      {uiSettings.showPhoneticPos && card.phonetic ? ` ${card.phonetic}` : ''} —{' '}
                      {getCardPrimaryMeaning(card)}
                      {card.example ? ` • “${card.example}”` : ''}
                    </div>
                  </div>
                )}
              </div>

              {/* Bottom Shortcut Dock matching Reference Screenshot 1 */}
              <div className="practice-shortcut-dock">
                <button
                  type="button"
                  className="shortcut-nav-circle"
                  onClick={handlePrev}
                  title="Câu trước"
                >
                  <ChevronLeft size={16} />
                </button>

                <button
                  type="button"
                  className="shortcut-pill-btn"
                  onClick={() => speakCurrentTarget(card)}
                >
                  <kbd>Ctrl</kbd>
                  <Volume2 size={14} />
                  <span>Phát âm</span>
                </button>

                <button
                  type="button"
                  className={`shortcut-pill-btn ${revealedAnswer ? 'is-active' : ''}`}
                  onClick={() => setRevealedAnswer((v) => !v)}
                >
                  <kbd>Alt</kbd>
                  <span>Hiện đáp án</span>
                </button>

                <button
                  type="button"
                  className="shortcut-pill-btn"
                  onClick={resetCurrentQuestion}
                >
                  <kbd>Ctrl</kbd>
                  <kbd>Alt</kbd>
                  <span>Làm lại</span>
                </button>

                <button
                  type="button"
                  className="shortcut-pill-btn is-primary"
                  onClick={handleContinueOrCheck}
                >
                  <kbd>Enter</kbd>
                  <span>{status === 'idle' && typed.trim() ? 'Kiểm tra' : 'Tiếp tục'}</span>
                </button>

                <button
                  type="button"
                  className="shortcut-nav-circle"
                  onClick={handleNext}
                  title="Câu tiếp"
                >
                  <ChevronRight size={16} />
                </button>
              </div>
            </>
          )
        )}
      </div>

      {showSettingsModal && (
        <PracticeSettingsModal
          settings={uiSettings}
          onChange={updateUiSettings}
          onClose={() => setShowSettingsModal(false)}
        />
      )}
    </div>
  );
};
