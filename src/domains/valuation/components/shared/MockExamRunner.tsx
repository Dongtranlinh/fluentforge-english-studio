import React, { useEffect, useMemo, useState } from 'react';
import {
  BookMarked,
  CheckCircle2,
  Clock,
  Play,
  Send,
  Trash2,
  XCircle,
} from 'lucide-react';
import { FocusExpandBox } from '../../../../components/common/FocusExpandBox';
import {
  InlineMarkdownLatex,
  MarkdownLatexView,
} from '../../../../engines/knowledge/components/MarkdownLatexView';
import {
  KbExamAnswerDraft,
  KbExamSession,
  KbExercise,
} from '../../../../engines/knowledge/types';
import { useValuation } from '../../ValuationContext';

function shuffleArray<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function formatCountdown(sec: number): string {
  const safe = Math.max(0, sec);
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export const MockExamRunner: React.FC = () => {
  const {
    topics,
    exercises,
    progressMap,
    examSessions,
    openQuickRef,
    startMockExam,
    updateMockExamDraft,
    submitMockExam,
    deleteExamSession,
  } = useValuation();

  const eligibleTopics = useMemo(
    () =>
      topics.filter(
        (t) => t.templateKind !== 'reference-only' && t.templateKind !== 'exam-hub'
      ),
    [topics]
  );

  const [selectedSlugs, setSelectedSlugs] = useState<string[]>(() =>
    eligibleTopics.map((t) => t.slug)
  );
  const [mcqCount, setMcqCount] = useState(10);
  const [essayCount, setEssayCount] = useState(2);
  const [durationMinutes, setDurationMinutes] = useState(45);
  const [onlyMistakes, setOnlyMistakes] = useState(false);
  const [reviewingSessionId, setReviewingSessionId] = useState<string | null>(null);
  const [remainingSec, setRemainingSec] = useState<number>(0);

  // Sync default selected slugs once topics finish loading
  useEffect(() => {
    if (selectedSlugs.length === 0 && eligibleTopics.length > 0) {
      setSelectedSlugs(eligibleTopics.map((t) => t.slug));
    }
  }, [eligibleTopics, selectedSlugs.length]);

  const activeSession: KbExamSession | undefined = useMemo(
    () => examSessions.find((s) => s.status === 'in-progress'),
    [examSessions]
  );

  const reviewingSession: KbExamSession | undefined = useMemo(
    () =>
      reviewingSessionId
        ? examSessions.find((s) => s.id === reviewingSessionId)
        : undefined,
    [examSessions, reviewingSessionId]
  );

  // Live countdown timer for in-progress Mock Exam (F5-persistent via endsAt!)
  useEffect(() => {
    if (!activeSession) return;

    const computeLeft = () =>
      Math.max(0, Math.round((new Date(activeSession.endsAt).getTime() - Date.now()) / 1000));

    setRemainingSec(computeLeft());

    const timer = window.setInterval(() => {
      const left = computeLeft();
      setRemainingSec(left);
      if (left <= 0) {
        window.clearInterval(timer);
        void submitMockExam(activeSession.id, activeSession.answersJson).then((done) => {
          if (done) setReviewingSessionId(done.id);
        });
      }
    }, 1000);

    return () => window.clearInterval(timer);
  }, [activeSession, submitMockExam]);

  const candidatePool = useMemo(() => {
    return exercises.filter((ex) => {
      if (!selectedSlugs.includes(ex.topicSlug)) return false;
      if (onlyMistakes) {
        const p = progressMap.get(ex.id);
        if (!p?.isWrong && !p?.isMarked) return false;
      }
      return true;
    });
  }, [exercises, selectedSlugs, onlyMistakes, progressMap]);

  const availableMcq = candidatePool.filter((e) => e.type === 'mcq');
  const availableEssay = candidatePool.filter((e) => e.type === 'essay');

  const handleStartExam = async () => {
    const pickedMcqs = shuffleArray(availableMcq).slice(0, mcqCount);
    const pickedEssays = shuffleArray(availableEssay).slice(0, essayCount);
    const questionIds = [...pickedMcqs, ...pickedEssays].map((q) => q.id);
    if (questionIds.length === 0) return;

    const title = `Đề thi thử (${pickedMcqs.length} MCQ + ${pickedEssays.length} Tự luận)`;
    setReviewingSessionId(null);
    await startMockExam(
      {
        topicSlugs: selectedSlugs,
        mcqCount: pickedMcqs.length,
        essayCount: pickedEssays.length,
        durationMinutes,
        onlyMistakes,
      },
      questionIds,
      title
    );
  };

  const updateAnswer = (qId: string, patch: Partial<KbExamAnswerDraft>) => {
    if (!activeSession) return;
    const cur = activeSession.answersJson[qId] ?? {};
    const nextAnswers = {
      ...activeSession.answersJson,
      [qId]: { ...cur, ...patch },
    };
    void updateMockExamDraft(activeSession.id, nextAnswers);
  };

  const exMap = useMemo(() => new Map<string, KbExercise>(exercises.map((e) => [e.id, e])), [exercises]);

  // 1. ACTIVE EXAM MODE
  if (activeSession) {
    const sessionQuestions = activeSession.questionIds
      .map((id) => exMap.get(id))
      .filter((x): x is KbExercise => Boolean(x));

    return (
      <FocusExpandBox
        title={activeSession.title}
        subtitle={`Còn lại: ${formatCountdown(remainingSec)}`}
      >
        {({ expandButton }) => (
          <div className="stack-md">
            <div
              className="card toolbar-row"
              style={{
                padding: '0.95rem 1.2rem',
                position: 'sticky',
                top: '64px',
                zIndex: 20,
                border: '1.5px solid var(--primary)',
                flexWrap: 'wrap',
                gap: '0.6rem',
              }}
            >
              <div className="toolbar-group" style={{ gap: '0.55rem' }}>
                <Clock size={18} style={{ color: remainingSec < 180 ? 'var(--rose)' : 'var(--primary)' }} />
                <strong style={{ fontSize: '1.1rem', fontFamily: 'var(--font-mono)' }}>
                  {formatCountdown(remainingSec)}
                </strong>
                <span className="small-text muted-text">
                  · Tự động lưu nháp (F5 không mất bài)
                </span>
              </div>

              <div className="toolbar-group">
                {expandButton}
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() => {
                    if (window.confirm('Nộp bài thi thử và chấm điểm ngay?')) {
                      void submitMockExam(activeSession.id, activeSession.answersJson).then(
                        (done) => {
                          if (done) setReviewingSessionId(done.id);
                        }
                      );
                    }
                  }}
                >
                  <Send size={14} /> Nộp bài &amp; Chấm điểm
                </button>
              </div>
            </div>

            {sessionQuestions.map((ex, idx) => {
              const draft = activeSession.answersJson[ex.id] ?? {};
              return (
                <div key={ex.id} className="card stack-md" style={{ padding: '1.15rem 1.25rem' }}>
                  <div className="toolbar-group">
                    <span className={`pill ${ex.type === 'mcq' ? 'pill-teal' : 'pill-amber'}`}>
                      Câu {idx + 1} · {ex.type === 'mcq' ? 'Trắc nghiệm' : 'Tự luận'}
                    </span>
                  </div>

                  <MarkdownLatexView content={ex.questionMd} />

                  {ex.type === 'mcq' ? (
                    <div className="stack-xs">
                      {Object.entries(ex.options).map(([k, v]) => {
                        const picked = draft.mcqChoice === k;
                        return (
                          <button
                            key={k}
                            type="button"
                            onClick={() => updateAnswer(ex.id, { mcqChoice: k })}
                            style={{
                              display: 'flex',
                              gap: '0.65rem',
                              padding: '0.62rem 0.85rem',
                              borderRadius: '10px',
                              border: `1.5px solid ${picked ? 'var(--primary)' : 'var(--border)'}`,
                              background: picked ? 'var(--primary-soft)' : 'var(--surface-subtle)',
                              textAlign: 'left',
                              cursor: 'pointer',
                            }}
                          >
                            <strong>{k}.</strong>
                            <span>
                              <InlineMarkdownLatex text={v} />
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="stack-xs">
                      <textarea
                        rows={4}
                        value={draft.essayNotes ?? ''}
                        onChange={(e) => updateAnswer(ex.id, { essayNotes: e.target.value })}
                        placeholder="Ghi dàn ý công thức / kết quả nháp (hoặc giải ra giấy)..."
                      />
                      <div className="toolbar-group" style={{ gap: '0.45rem' }}>
                        <span className="small-text muted-text">Tự đánh giá sau khi giải:</span>
                        <button
                          type="button"
                          className={`btn btn-sm ${
                            draft.essaySelfEval === 'needs-review'
                              ? 'btn-primary'
                              : 'btn-secondary'
                          }`}
                          onClick={() =>
                            updateAnswer(ex.id, {
                              essaySelfEval:
                                draft.essaySelfEval === 'needs-review'
                                  ? 'mastered'
                                  : 'needs-review',
                            })
                          }
                        >
                          {draft.essaySelfEval === 'needs-review'
                            ? 'Sẽ ghim vào Sổ tay lỗi sai khi nộp'
                            : 'Đánh dấu cần ôn lại sau khi nộp'}
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </FocusExpandBox>
    );
  }

  // 2. REVIEW SUBMITTED SESSION MODE
  if (reviewingSession) {
    const res = reviewingSession.resultJson;
    const questions = reviewingSession.questionIds
      .map((id) => exMap.get(id))
      .filter((x): x is KbExercise => Boolean(x));

    return (
      <div className="stack-md">
        <div className="card stack-sm" style={{ padding: '1.2rem' }}>
          <div className="toolbar-row" style={{ flexWrap: 'wrap', gap: '0.6rem' }}>
            <div>
              <h3>Kết quả: {reviewingSession.title}</h3>
              <p className="small-text muted-text">
                Trắc nghiệm đúng:{' '}
                <strong>
                  {res?.correctMcq ?? 0}/{res?.totalMcq ?? 0} ({res?.scorePct ?? 0}%)
                </strong>{' '}
                · Các câu trắc nghiệm sai đã tự động chuyển vào Sổ tay lỗi sai.
              </p>
            </div>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => setReviewingSessionId(null)}
            >
              Tạo đề thi thử mới
            </button>
          </div>
        </div>

        {questions.map((ex, idx) => {
          const ans = reviewingSession.answersJson[ex.id];
          const isRight =
            ex.type === 'mcq' &&
            (ans?.mcqChoice ?? '').toUpperCase() === ex.correctAnswer.trim().toUpperCase();

          return (
            <div key={ex.id} className="card stack-md" style={{ padding: '1.15rem 1.25rem' }}>
              <div className="toolbar-group" style={{ flexWrap: 'wrap', gap: '0.4rem' }}>
                <span className="pill">Câu {idx + 1}</span>
                {ex.type === 'mcq' ? (
                  <span className={`pill ${isRight ? 'pill-teal' : 'pill-rose'}`}>
                    {isRight ? (
                      <>
                        <CheckCircle2 size={13} /> Đúng ({ans?.mcqChoice})
                      </>
                    ) : (
                      <>
                        <XCircle size={13} /> Chọn: {ans?.mcqChoice || 'Bỏ trống'} · Đáp án:{' '}
                        {ex.correctAnswer}
                      </>
                    )}
                  </span>
                ) : (
                  <span className="pill pill-amber">Tự luận — Đối chiếu lời giải</span>
                )}
              </div>

              <MarkdownLatexView
                content={ex.questionMd}
                onOpenRef={(code) => openQuickRef(ex.refIds, code)}
              />

              {ex.type === 'essay' && ans?.essayNotes && (
                <div className="kb-md-pre">Bài nháp của bạn: {ans.essayNotes}</div>
              )}

              <div
                className="stack-sm"
                style={{
                  padding: '0.9rem 1rem',
                  borderRadius: '11px',
                  background: 'var(--surface-subtle)',
                  border: '1px solid var(--border)',
                }}
              >
                <div className="toolbar-row" style={{ flexWrap: 'wrap', gap: '0.4rem' }}>
                  <strong className="small-text">Lời giải &amp; Căn cứ tra cứu</strong>
                  <div className="toolbar-group" style={{ flexWrap: 'wrap', gap: '0.35rem' }}>
                    {ex.refIds.map((code) => (
                      <button
                        key={code}
                        type="button"
                        className="kb-ref-chip"
                        onClick={() => openQuickRef(ex.refIds, code)}
                      >
                        <BookMarked size={12} /> {code}
                      </button>
                    ))}
                  </div>
                </div>
                <MarkdownLatexView
                  content={ex.solutionMd}
                  onOpenRef={(code) => openQuickRef(ex.refIds, code)}
                />
              </div>
            </div>
          );
        })}
      </div>
    );
  }

  // 3. CONFIGURE NEW MOCK EXAM + HISTORY
  const submittedHistory = examSessions.filter((s) => s.status === 'submitted');

  return (
    <div className="stack-md">
      <div className="card stack-md" style={{ padding: '1.25rem' }}>
        <div>
          <h3>Cấu hình Đề thi thử tổng hợp (Mock Exam)</h3>
          <p className="small-text muted-text">
            Tùy chọn phạm vi chuyên đề, số câu Trắc nghiệm / Tự luận và thời gian bấm giờ.
          </p>
        </div>

        <div className="stack-xs">
          <div className="toolbar-row">
            <strong className="small-text">1. Chọn các chuyên đề đưa vào đề ({selectedSlugs.length})</strong>
            <div className="toolbar-group">
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => setSelectedSlugs(eligibleTopics.map((t) => t.slug))}
              >
                Chọn tất cả
              </button>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => setSelectedSlugs([])}
              >
                Bỏ chọn
              </button>
            </div>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
              gap: '0.45rem',
            }}
          >
            {eligibleTopics.map((t) => {
              const checked = selectedSlugs.includes(t.slug);
              return (
                <label
                  key={t.slug}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.5rem',
                    padding: '0.5rem 0.7rem',
                    borderRadius: '9px',
                    border: `1px solid ${checked ? 'var(--primary)' : 'var(--border)'}`,
                    background: checked ? 'var(--primary-soft)' : 'var(--surface-subtle)',
                    cursor: 'pointer',
                    fontSize: '0.84rem',
                  }}
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() =>
                      setSelectedSlugs((prev) =>
                        checked ? prev.filter((s) => s !== t.slug) : [...prev, t.slug]
                      )
                    }
                    style={{ width: 'auto' }}
                  />
                  <span>{t.title}</span>
                </label>
              );
            })}
          </div>
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))',
            gap: '0.65rem',
          }}
        >
          <label className="field">
            <span className="small-text muted-text">
              Số câu Trắc nghiệm (Kho: {availableMcq.length})
            </span>
            <input
              type="number"
              min={0}
              max={100}
              value={mcqCount}
              onChange={(e) => setMcqCount(Math.max(0, Number(e.target.value)))}
            />
          </label>
          <label className="field">
            <span className="small-text muted-text">
              Số bài Tự luận (Kho: {availableEssay.length})
            </span>
            <input
              type="number"
              min={0}
              max={20}
              value={essayCount}
              onChange={(e) => setEssayCount(Math.max(0, Number(e.target.value)))}
            />
          </label>
          <label className="field">
            <span className="small-text muted-text">Thời gian làm bài (phút)</span>
            <input
              type="number"
              min={5}
              max={240}
              value={durationMinutes}
              onChange={(e) => setDurationMinutes(Math.max(5, Number(e.target.value)))}
            />
          </label>
        </div>

        <label className="toolbar-group" style={{ gap: '0.5rem', cursor: 'pointer' }}>
          <input
            type="checkbox"
            checked={onlyMistakes}
            onChange={(e) => setOnlyMistakes(e.target.checked)}
            style={{ width: 'auto' }}
          />
          <span className="small-text">
            Chỉ rút câu hỏi từ <strong>Sổ tay lỗi sai</strong> để kiểm tra lại lỗ hổng kiến thức
          </span>
        </label>

        <div className="toolbar-row">
          <span className="small-text muted-text">
            Sẵn sàng rút: <strong>{Math.min(mcqCount, availableMcq.length)}</strong> câu MCQ +{' '}
            <strong>{Math.min(essayCount, availableEssay.length)}</strong> bài Tự luận
          </span>
          <button
            type="button"
            className="btn btn-primary"
            disabled={
              Math.min(mcqCount, availableMcq.length) +
                Math.min(essayCount, availableEssay.length) ===
              0
            }
            onClick={() => void handleStartExam()}
          >
            <Play size={15} /> Bắt đầu làm bài thi
          </button>
        </div>
      </div>

      {submittedHistory.length > 0 && (
        <div className="card stack-sm" style={{ padding: '1.15rem 1.25rem' }}>
          <h4>Lịch sử các đề thi thử ({submittedHistory.length})</h4>
          {submittedHistory.map((s) => (
            <div
              key={s.id}
              className="toolbar-row"
              style={{
                padding: '0.65rem 0.85rem',
                borderRadius: '10px',
                background: 'var(--surface-subtle)',
                border: '1px solid var(--border)',
                flexWrap: 'wrap',
                gap: '0.5rem',
              }}
            >
              <div>
                <strong>{s.title}</strong>
                <div className="small-text muted-text">
                  Điểm MCQ: {s.resultJson?.correctMcq ?? 0}/{s.resultJson?.totalMcq ?? 0} (
                  {s.resultJson?.scorePct ?? 0}%) ·{' '}
                  {new Date(s.startedAt).toLocaleString('vi-VN')}
                </div>
              </div>
              <div className="toolbar-group">
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => setReviewingSessionId(s.id)}
                >
                  Xem lại đề &amp; lời giải
                </button>
                <button
                  type="button"
                  className="btn btn-danger btn-sm"
                  onClick={() => void deleteExamSession(s.id)}
                >
                  <Trash2 size={13} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
