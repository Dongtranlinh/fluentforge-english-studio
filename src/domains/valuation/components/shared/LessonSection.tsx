import React from 'react';
import { BookMarked, Pencil, Plus, Trash2 } from 'lucide-react';
import { FocusExpandBox } from '../../../../components/common/FocusExpandBox';
import { MarkdownLatexView } from '../../../../engines/knowledge/components/MarkdownLatexView';
import { KbLesson, KbValuationApproach } from '../../../../engines/knowledge/types';
import { useValuation } from '../../ValuationContext';

const APPROACH_BADGE: Record<KbValuationApproach, string> = {
  general: 'Tổng quan',
  market: 'Cách tiếp cận Thị trường',
  cost: 'Cách tiếp cận Chi phí',
  income: 'Cách tiếp cận Thu nhập',
};

interface LessonSectionProps {
  sectionId?: string;
  topicSlug: string;
  lessons: KbLesson[];
  presetApproach?: KbValuationApproach;
  emptyHint?: string;
}

export const LessonSection: React.FC<LessonSectionProps> = ({
  sectionId = 'sec-lessons',
  topicSlug,
  lessons,
  presetApproach = 'general',
  emptyHint = 'Chưa có bài học lý thuyết ở mục này.',
}) => {
  const { openQuickRef, openCrudEditor, deleteLesson } = useValuation();

  return (
    <section id={sectionId} className="stack-md val-nav-anchor">
      <div className="toolbar-row" style={{ flexWrap: 'wrap', gap: '0.5rem' }}>
        <strong className="small-text muted-text">
          Lý thuyết chuyên đề ({lessons.length} bài)
        </strong>
        <button
          type="button"
          className="btn btn-primary btn-sm"
          onClick={() =>
            openCrudEditor({
              kind: 'lesson',
              presetTopicSlug: topicSlug,
              presetApproach,
            })
          }
        >
          <Plus size={14} /> + Add Lý thuyết
        </button>
      </div>

      {lessons.length === 0 ? (
        <div className="card" style={{ padding: '1.6rem', textAlign: 'center' }}>
          <p className="muted-text small-text">
            {emptyHint} Nhấn <strong>+ Add Lý thuyết</strong> để soạn nội dung Markdown, bảng biểu &amp; công thức LaTeX.
          </p>
        </div>
      ) : (
        lessons.map((lesson) => (
          <FocusExpandBox
            key={lesson.id}
            title={lesson.title}
            subtitle={APPROACH_BADGE[lesson.approach]}
          >
            {({ expandButton }) => (
              <article id={`lesson-card-${lesson.id}`} className="card stack-md val-nav-anchor" style={{ padding: '1.25rem' }}>
                <div className="toolbar-row" style={{ alignItems: 'flex-start', gap: '0.75rem', flexWrap: 'wrap' }}>
                  <div className="stack-xs" style={{ flex: 1, minWidth: '220px' }}>
                    <div className="toolbar-group" style={{ flexWrap: 'wrap', gap: '0.35rem' }}>
                      <span className="pill pill-teal">{APPROACH_BADGE[lesson.approach]}</span>
                      {lesson.methodTag && <span className="pill">{lesson.methodTag}</span>}
                    </div>
                    <h3 style={{ fontSize: '1.08rem' }}>{lesson.title}</h3>
                    {lesson.summaryMd && (
                      <p className="small-text muted-text">{lesson.summaryMd}</p>
                    )}
                  </div>

                  <div className="toolbar-group" style={{ flexWrap: 'wrap' }}>
                    {expandButton}
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() =>
                        openCrudEditor({
                          kind: 'lesson',
                          item: lesson,
                          presetTopicSlug: lesson.topicSlug,
                        })
                      }
                    >
                      <Pencil size={13} /> Sửa
                    </button>
                    <button
                      type="button"
                      className="btn btn-danger btn-sm"
                      onClick={() => {
                        if (window.confirm(`Xóa bài lý thuyết "${lesson.title}"?`)) {
                          void deleteLesson(lesson.id);
                        }
                      }}
                    >
                      <Trash2 size={13} /> Xóa
                    </button>
                  </div>
                </div>

                <MarkdownLatexView
                  content={lesson.contentMd}
                  onOpenRef={(code) =>
                    openQuickRef(
                      lesson.refIds.includes(code) ? lesson.refIds : [code, ...lesson.refIds],
                      code
                    )
                  }
                />

                {lesson.refIds.length > 0 && (
                  <div
                    className="toolbar-group"
                    style={{
                      flexWrap: 'wrap',
                      gap: '0.4rem',
                      paddingTop: '0.65rem',
                      borderTop: '1px solid var(--border)',
                    }}
                  >
                    <span className="small-text muted-text">Căn cứ &amp; Công thức liên kết:</span>
                    {lesson.refIds.map((code) => (
                      <button
                        key={code}
                        type="button"
                        className="kb-ref-chip"
                        onClick={() => openQuickRef(lesson.refIds, code)}
                      >
                        <BookMarked size={12} /> {code}
                      </button>
                    ))}
                  </div>
                )}
              </article>
            )}
          </FocusExpandBox>
        ))
      )}
    </section>
  );
};
