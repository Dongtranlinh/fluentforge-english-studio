import React, { useState } from 'react';
import {
  Bookmark,
  BookMarked,
  CheckCircle2,
  Eye,
  EyeOff,
  MessageSquarePlus,
  Pencil,
  Plus,
  Trash2,
  XCircle,
} from 'lucide-react';
import {
  InlineMarkdownLatex,
  MarkdownLatexView,
} from '../../../../engines/knowledge/components/MarkdownLatexView';
import { KbExercise, KbValuationApproach } from '../../../../engines/knowledge/types';
import { useValuation } from '../../ValuationContext';

interface ExerciseListProps {
  sectionId?: string;
  topicSlug: string;
  exercises: KbExercise[];
  presetApproach?: KbValuationApproach;
  hideAddButton?: boolean;
}

export const ExerciseList: React.FC<ExerciseListProps> = ({
  sectionId = 'sec-exercises',
  topicSlug,
  exercises,
  presetApproach = 'general',
  hideAddButton = false,
}) => {
  const {
    progressMap,
    openQuickRef,
    openCrudEditor,
    deleteExercise,
    recordMcqAttempt,
    toggleManualMark,
    saveExerciseNote,
  } = useValuation();

  const [selectedOptions, setSelectedOptions] = useState<Record<string, string>>({});
  const [checkedMcqs, setCheckedMcqs] = useState<Record<string, boolean>>({});
  const [revealedSolutions, setRevealedSolutions] = useState<Record<string, boolean>>({});
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);
  const [noteDraft, setNoteDraft] = useState('');

  return (
    <section id={sectionId} className="stack-md val-nav-anchor">
      {!hideAddButton && (
        <div className="toolbar-row" style={{ flexWrap: 'wrap', gap: '0.5rem' }}>
          <strong className="small-text muted-text">
            Danh sách bài tập ({exercises.length} câu)
          </strong>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={() =>
              openCrudEditor({
                kind: 'exercise',
                presetTopicSlug: topicSlug,
                presetApproach,
              })
            }
          >
            <Plus size={14} /> + Add Bài tập
          </button>
        </div>
      )}

      {exercises.length === 0 ? (
        <div className="card" style={{ padding: '1.6rem', textAlign: 'center' }}>
          <p className="muted-text small-text">
            Chưa có bài tập nào trong bộ lọc này. Bấm <strong>+ Add Bài tập</strong> hoặc nạp hàng loạt qua JSON.
          </p>
        </div>
      ) : (
        exercises.map((ex, idx) => {
          const prog = progressMap.get(ex.id);
          const chosen = selectedOptions[ex.id] ?? '';
          const isChecked = Boolean(checkedMcqs[ex.id]);
          const isMcqCorrect =
            isChecked && chosen.toUpperCase() === ex.correctAnswer.trim().toUpperCase();
          const showSolution =
            ex.type === 'mcq' ? isChecked : Boolean(revealedSolutions[ex.id]);

          return (
            <div key={ex.id} id={`ex-card-${ex.id}`} className="card stack-md val-nav-anchor" style={{ padding: '1.15rem 1.25rem' }}>
              {/* Header row */}
              <div className="toolbar-row" style={{ flexWrap: 'wrap', gap: '0.5rem' }}>
                <div className="toolbar-group" style={{ flexWrap: 'wrap', gap: '0.35rem' }}>
                  <span className={`pill ${ex.type === 'mcq' ? 'pill-teal' : 'pill-amber'}`}>
                    Câu {idx + 1} · {ex.type === 'mcq' ? 'Trắc nghiệm' : 'Tự luận'}
                  </span>
                  {ex.methodTag && <span className="pill">{ex.methodTag}</span>}
                  {ex.sourceLabel && (
                    <span className="small-text muted-text">{ex.sourceLabel}</span>
                  )}
                  {prog?.isWrong && (
                    <span className="pill pill-rose" title="Tự động lưu trong Sổ tay lỗi sai">
                      Đang trong Sổ tay lỗi sai
                    </span>
                  )}
                  {prog?.isMarked && (
                    <span className="pill pill-amber">Đã ghim cần ôn</span>
                  )}
                </div>

                <div className="toolbar-group" style={{ flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    className={`btn btn-sm ${prog?.isMarked ? 'btn-primary' : 'btn-secondary'}`}
                    onClick={() => void toggleManualMark(ex.id)}
                    title="Ghim thủ công bài này vào Sổ tay lỗi sai để ôn lại"
                  >
                    <Bookmark size={13} />
                    {prog?.isMarked ? 'Đã đánh dấu cần ôn' : 'Đánh dấu cần ôn'}
                  </button>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => {
                      setEditingNoteId(editingNoteId === ex.id ? null : ex.id);
                      setNoteDraft(prog?.personalNote ?? '');
                    }}
                    title="Ghi chú bẫy đề thi / lỗi hay nhầm"
                  >
                    <MessageSquarePlus size={13} />
                  </button>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() =>
                      openCrudEditor({
                        kind: 'exercise',
                        item: ex,
                        presetTopicSlug: ex.topicSlug,
                      })
                    }
                  >
                    <Pencil size={13} /> Sửa
                  </button>
                  <button
                    type="button"
                    className="btn btn-danger btn-sm"
                    onClick={() => {
                      if (window.confirm('Xóa bài tập này?')) {
                        void deleteExercise(ex.id);
                      }
                    }}
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              </div>

              {/* Question Body (Markdown + Tables + LaTeX) */}
              <MarkdownLatexView
                content={ex.questionMd}
                onOpenRef={(code) => openQuickRef(ex.refIds.length ? ex.refIds : [code], code)}
              />

              {/* MCQ Options */}
              {ex.type === 'mcq' && (
                <div className="stack-xs">
                  {Object.entries(ex.options).map(([optKey, optText]) => {
                    const isPicked = chosen === optKey;
                    const isRightOpt =
                      optKey.toUpperCase() === ex.correctAnswer.trim().toUpperCase();

                    let borderColor = 'var(--border)';
                    let bg = 'var(--surface-subtle)';
                    if (isChecked) {
                      if (isRightOpt) {
                        borderColor = 'var(--teal)';
                        bg = 'var(--teal-soft)';
                      } else if (isPicked) {
                        borderColor = 'var(--rose)';
                        bg = 'var(--rose-soft)';
                      }
                    } else if (isPicked) {
                      borderColor = 'var(--primary)';
                      bg = 'var(--primary-soft)';
                    }

                    return (
                      <button
                        key={optKey}
                        type="button"
                        onClick={() => {
                          setSelectedOptions((prev) => ({ ...prev, [ex.id]: optKey }));
                          if (isChecked) {
                            setCheckedMcqs((prev) => ({ ...prev, [ex.id]: false }));
                          }
                        }}
                        style={{
                          display: 'flex',
                          alignItems: 'flex-start',
                          gap: '0.65rem',
                          width: '100%',
                          padding: '0.65rem 0.85rem',
                          borderRadius: '10px',
                          border: `1.5px solid ${borderColor}`,
                          background: bg,
                          textAlign: 'left',
                          cursor: 'pointer',
                        }}
                      >
                        <strong style={{ minWidth: '1.3rem' }}>{optKey}.</strong>
                        <span style={{ flex: 1 }}>
                          <InlineMarkdownLatex
                            text={optText}
                            onOpenRef={(code) => openQuickRef(ex.refIds, code)}
                          />
                        </span>
                      </button>
                    );
                  })}

                  <div className="toolbar-row" style={{ paddingTop: '0.35rem', flexWrap: 'wrap', gap: '0.5rem' }}>
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      disabled={!chosen}
                      onClick={() => {
                        const right =
                          chosen.toUpperCase() === ex.correctAnswer.trim().toUpperCase();
                        setCheckedMcqs((prev) => ({ ...prev, [ex.id]: true }));
                        void recordMcqAttempt(ex.id, chosen, right);
                      }}
                    >
                      Kiểm tra đáp án
                    </button>

                    {isChecked && (
                      <span
                        className={`pill ${isMcqCorrect ? 'pill-teal' : 'pill-rose'}`}
                        style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}
                      >
                        {isMcqCorrect ? (
                          <>
                            <CheckCircle2 size={14} /> Chính xác! (Đã tự gỡ khỏi Sổ tay lỗi sai nếu có)
                          </>
                        ) : (
                          <>
                            <XCircle size={14} /> Chưa đúng — Đáp án chuẩn: {ex.correctAnswer} (Đã lưu vào Sổ tay lỗi sai)
                          </>
                        )}
                      </span>
                    )}
                  </div>
                </div>
              )}

              {/* Essay reveal solution button */}
              {ex.type === 'essay' && (
                <div className="toolbar-group" style={{ flexWrap: 'wrap', gap: '0.5rem' }}>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() =>
                      setRevealedSolutions((prev) => ({ ...prev, [ex.id]: !prev[ex.id] }))
                    }
                  >
                    {showSolution ? <EyeOff size={14} /> : <Eye size={14} />}
                    {showSolution ? 'Ẩn lời giải chi tiết' : 'Hiện lời giải chi tiết để đối chiếu'}
                  </button>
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
              )}

              {/* Personal mistake note editor */}
              {(editingNoteId === ex.id || prog?.personalNote) && (
                <div
                  className="stack-xs"
                  style={{
                    padding: '0.7rem 0.85rem',
                    borderRadius: '10px',
                    background: 'var(--amber-soft)',
                    border: '1px solid var(--amber-border)',
                  }}
                >
                  {editingNoteId === ex.id ? (
                    <>
                      <strong className="small-text">Ghi chú lỗi sai / lưu ý cá nhân:</strong>
                      <textarea
                        rows={2}
                        value={noteDraft}
                        onChange={(e) => setNoteDraft(e.target.value)}
                        placeholder="VD: Cẩn thận dùng tuổi đời hiệu quả Thq thay vì tuổi đời thực tế..."
                      />
                      <div className="toolbar-group">
                        <button
                          type="button"
                          className="btn btn-primary btn-sm"
                          onClick={() => {
                            void saveExerciseNote(ex.id, noteDraft.trim());
                            setEditingNoteId(null);
                          }}
                        >
                          Lưu ghi chú
                        </button>
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() => setEditingNoteId(null)}
                        >
                          Đóng
                        </button>
                      </div>
                    </>
                  ) : (
                    <div className="toolbar-row">
                      <span className="small-text">
                        <strong>Lưu ý cá nhân:</strong> {prog?.personalNote}
                      </span>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => {
                          setEditingNoteId(ex.id);
                          setNoteDraft(prog?.personalNote ?? '');
                        }}
                      >
                        Sửa
                      </button>
                    </div>
                  )}
                </div>
              )}

              {/* Solution & Quick Reference Chips */}
              {showSolution && (
                <div
                  className="stack-sm"
                  style={{
                    padding: '0.95rem 1.05rem',
                    borderRadius: '12px',
                    background: 'var(--surface-subtle)',
                    border: '1px solid var(--border)',
                  }}
                >
                  <div className="toolbar-row" style={{ flexWrap: 'wrap', gap: '0.4rem' }}>
                    <strong className="small-text" style={{ color: 'var(--primary)' }}>
                      Lời giải &amp; Giải thích chi tiết
                    </strong>
                    {ex.refIds.length > 0 && (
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
                    )}
                  </div>
                  {ex.solutionMd ? (
                    <MarkdownLatexView
                      content={ex.solutionMd}
                      onOpenRef={(code) => openQuickRef(ex.refIds.length ? ex.refIds : [code], code)}
                    />
                  ) : (
                    <p className="small-text muted-text">Chưa nhập lời giải chi tiết.</p>
                  )}
                </div>
              )}
            </div>
          );
        })
      )}
    </section>
  );
};
