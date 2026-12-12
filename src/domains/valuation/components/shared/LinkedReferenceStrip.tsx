import React, { useEffect, useState } from 'react';
import { BookMarked, ChevronDown, ChevronUp, FileText, Pencil, Plus, Trash2 } from 'lucide-react';
import { MarkdownLatexView } from '../../../../engines/knowledge/components/MarkdownLatexView';
import { KbReference, KbRefType } from '../../../../engines/knowledge/types';
import { resolveLegalFullText } from '../../legalFullTextRegistry';
import { useValuation } from '../../ValuationContext';

const REF_TYPE_BADGES: Record<KbRefType, string> = {
  law: 'Luật Giá',
  decree: 'Nghị định',
  circular: 'Thông tư BTC',
  standard: 'Chuẩn mực TĐGVN',
  principle: 'Nguyên lý',
  formula: 'Công thức',
  symbol: 'Ký hiệu',
};

interface LinkedReferenceStripProps {
  sectionId?: string;
  title: string;
  subtitle?: string;
  references: KbReference[];
  presetGroup: 'law' | 'foundation';
  presetRefType: KbRefType;
  presetTags?: string[];
  addButtonLabel?: string;
  expandedOverrideId?: string | null;
}

export const LinkedReferenceStrip: React.FC<LinkedReferenceStripProps> = ({
  sectionId = 'sec-references',
  title,
  subtitle,
  references,
  presetGroup,
  presetRefType,
  presetTags = [],
  addButtonLabel = '+ Add Thẻ chuẩn (ref_id)',
  expandedOverrideId,
}) => {
  const { openQuickRef, openFullLegalDoc, openCrudEditor, deleteReference } = useValuation();
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});

  useEffect(() => {
    if (expandedOverrideId) {
      setExpandedIds((prev) => ({ ...prev, [expandedOverrideId]: true }));
    }
  }, [expandedOverrideId]);

  const toggleExpand = (id: string) => {
    setExpandedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <section id={sectionId} className="stack-sm val-nav-anchor">
      <div className="toolbar-row" style={{ flexWrap: 'wrap', gap: '0.5rem' }}>
        <div>
          <strong className="small-text muted-text">
            {title} ({references.length})
          </strong>
          {subtitle && (
            <div className="small-text muted-text" style={{ fontSize: '0.78rem' }}>
              {subtitle}
            </div>
          )}
        </div>
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          onClick={() =>
            openCrudEditor({
              kind: 'reference',
              presetGroup,
              presetRefType,
              presetTags,
            })
          }
        >
          <Plus size={14} /> {addButtonLabel}
        </button>
      </div>

      {references.length > 0 && (
        <div className="stack-sm">
          {references.map((ref) => {
            const isOpen = Boolean(expandedIds[ref.id]);
            return (
              <div
                key={ref.id}
                id={`ref-card-${ref.id}`}
                className="card stack-sm val-nav-anchor"
                style={{
                  padding: '0.95rem 1.1rem',
                  borderLeft: '3px solid var(--primary)',
                }}
              >
                <div className="toolbar-row" style={{ alignItems: 'flex-start', gap: '0.6rem', flexWrap: 'wrap' }}>
                  <div className="stack-xs" style={{ flex: 1, minWidth: '220px' }}>
                    <div className="toolbar-group" style={{ flexWrap: 'wrap', gap: '0.35rem' }}>
                      <span className="pill pill-teal">
                        {REF_TYPE_BADGES[ref.refType] ?? ref.refType}
                      </span>
                      <button
                        type="button"
                        className="kb-ref-chip"
                        onClick={() => openQuickRef([ref.code], ref.code)}
                        title="Mở trong Quick Drawer"
                      >
                        <BookMarked size={12} /> {ref.code}
                      </button>
                      {ref.docNumber && <span className="pill">{ref.docNumber}</span>}
                      {ref.symbolNotation && (
                        <span className="pill pill-amber">
                          Ký hiệu: <strong>{ref.symbolNotation}</strong>
                        </span>
                      )}
                    </div>
                    <h4
                      style={{ fontSize: '0.98rem', cursor: 'pointer' }}
                      onClick={() => toggleExpand(ref.id)}
                    >
                      {ref.title}
                    </h4>
                  </div>

                  <div className="toolbar-group">
                    {resolveLegalFullText(ref) && (
                      <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        onClick={() => openFullLegalDoc(ref)}
                        title="Xem toàn văn văn bản pháp luật gốc"
                      >
                        <FileText size={13} /> Xem toàn văn
                      </button>
                    )}
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => toggleExpand(ref.id)}
                    >
                      {isOpen ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
                      {isOpen ? 'Thu gọn' : 'Xem chi tiết'}
                    </button>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => openCrudEditor({ kind: 'reference', item: ref })}
                    >
                      <Pencil size={13} /> Sửa
                    </button>
                    <button
                      type="button"
                      className="btn btn-danger btn-sm"
                      onClick={() => {
                        if (window.confirm(`Xóa thẻ "${ref.code}" khỏi kho chuẩn?`)) {
                          void deleteReference(ref.id);
                        }
                      }}
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>

                {ref.summaryMd && (
                  <div
                    style={{
                      padding: '0.6rem 0.8rem',
                      borderRadius: '9px',
                      background: 'var(--surface-subtle)',
                      border: '1px solid var(--border)',
                    }}
                  >
                    <MarkdownLatexView
                      content={ref.summaryMd}
                      onOpenRef={(code) => openQuickRef([code], code)}
                    />
                  </div>
                )}

                {isOpen && ref.contentMd && (
                  <div style={{ paddingTop: '0.4rem', borderTop: '1px solid var(--border)' }}>
                    <MarkdownLatexView
                      content={ref.contentMd}
                      onOpenRef={(code) => openQuickRef([code], code)}
                    />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
};
