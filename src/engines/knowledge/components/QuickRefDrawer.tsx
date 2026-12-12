import React, { useEffect, useState } from 'react';
import ReactDOM from 'react-dom';
import { ArrowRight, BookMarked, FileText, Pencil, Plus, X } from 'lucide-react';
import { OVERLAY_PRIORITY, useEscapeLayer } from '../../../core/overlayStack';
import { KbBacklinkSummary, KbReference } from '../types';
import { MarkdownLatexView } from './MarkdownLatexView';

const REF_TYPE_LABELS: Record<string, string> = {
  law: 'Luật Giá',
  decree: 'Nghị định',
  circular: 'Thông tư BTC',
  standard: 'Chuẩn mực TĐGVN',
  principle: 'Nguyên lý nền tảng',
  formula: 'Công thức tài chính',
  symbol: 'Ký hiệu chuẩn',
};

interface QuickRefDrawerProps {
  isOpen: boolean;
  refCodes: string[];
  initialActiveCode?: string;
  referenceMap: Map<string, KbReference>;
  backlinkMap: Map<string, KbBacklinkSummary>;
  onClose: () => void;
  onEditReference?: (ref: KbReference) => void;
  canOpenFullDoc?: (ref: KbReference) => boolean;
  onOpenFullDoc?: (ref: KbReference) => void;
  onCreateMissingReference?: (missingCode: string) => void;
  onJumpToTopic?: (topicSlug: string) => void;
}

export const QuickRefDrawer: React.FC<QuickRefDrawerProps> = ({
  isOpen,
  refCodes,
  initialActiveCode,
  referenceMap,
  backlinkMap,
  onClose,
  onEditReference,
  canOpenFullDoc,
  onOpenFullDoc,
  onCreateMissingReference,
  onJumpToTopic,
}) => {
  const [activeCode, setActiveCode] = useState<string>('');
  const [historyCodes, setHistoryCodes] = useState<string[]>([]);

  useEscapeLayer(isOpen, onClose, OVERLAY_PRIORITY.quickDrawer);

  useEffect(() => {
    if (!isOpen) return;
    const start = initialActiveCode || refCodes[0] || '';
    setActiveCode(start);
    setHistoryCodes(refCodes.length > 0 ? refCodes : start ? [start] : []);
  }, [isOpen, initialActiveCode, refCodes]);

  const handleOpenNestedCode = (code: string) => {
    setActiveCode(code);
    setHistoryCodes((prev) => (prev.includes(code) ? prev : [...prev, code]));
  };

  if (!isOpen || typeof document === 'undefined') return null;

  const currentRef = activeCode ? referenceMap.get(activeCode) : undefined;
  const backlinks = activeCode ? backlinkMap.get(activeCode) : undefined;

  return ReactDOM.createPortal(
    <div className="kb-drawer-backdrop" onClick={onClose}>
      <aside
        className="kb-quick-drawer"
        onClick={(e) => e.stopPropagation()}
        aria-label="Ngăn trượt tra cứu nhanh"
      >
        <div className="kb-drawer-header">
          <div className="toolbar-group" style={{ gap: '0.45rem' }}>
            <BookMarked size={17} style={{ color: 'var(--primary)' }} />
            <strong>Tra cứu nhanh (Quick Drawer)</strong>
          </div>
          <div className="toolbar-group">
            {currentRef && onOpenFullDoc && (!canOpenFullDoc || canOpenFullDoc(currentRef)) && (
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => onOpenFullDoc(currentRef)}
                title="Mở toàn văn văn bản pháp luật gốc"
              >
                <FileText size={13} /> Xem toàn văn
              </button>
            )}
            {currentRef && onEditReference && (
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => onEditReference(currentRef)}
              >
                <Pencil size={13} /> Sửa thẻ
              </button>
            )}
            <button type="button" className="icon-btn" onClick={onClose} aria-label="Đóng (Esc)">
              <X size={18} />
            </button>
          </div>
        </div>

        {/* Multi-ref pill tabs so learner switches among cited laws/formulas in 1 tap */}
        {historyCodes.length > 1 && (
          <div className="kb-drawer-tabs">
            {historyCodes.map((code) => (
              <button
                key={code}
                type="button"
                className={`kb-ref-chip ${code === activeCode ? 'is-active' : ''}`}
                onClick={() => setActiveCode(code)}
              >
                {code}
              </button>
            ))}
          </div>
        )}

        <div className="kb-drawer-body stack-md">
          {currentRef ? (
            <>
              <div className="stack-sm">
                <div className="toolbar-group" style={{ flexWrap: 'wrap', gap: '0.35rem' }}>
                  <span className="pill pill-teal">
                    {REF_TYPE_LABELS[currentRef.refType] ?? currentRef.refType}
                  </span>
                  <code>{currentRef.code}</code>
                  {currentRef.docNumber && (
                    <span className="pill">{currentRef.docNumber}</span>
                  )}
                  {currentRef.symbolNotation && (
                    <span className="pill pill-amber">
                      Ký hiệu: <strong>{currentRef.symbolNotation}</strong>
                    </span>
                  )}
                </div>
                <h3 style={{ fontSize: '1.08rem' }}>{currentRef.title}</h3>
              </div>

              {currentRef.summaryMd && (
                <div className="kb-drawer-summary-box">
                  <div className="small-text muted-text" style={{ marginBottom: '0.3rem', fontWeight: 700 }}>
                    Trích yếu / Công thức cốt lõi
                  </div>
                  <MarkdownLatexView
                    content={currentRef.summaryMd}
                    onOpenRef={handleOpenNestedCode}
                  />
                </div>
              )}

              {currentRef.contentMd && (
                <div className="stack-sm">
                  <MarkdownLatexView
                    content={currentRef.contentMd}
                    onOpenRef={handleOpenNestedCode}
                  />
                </div>
              )}

              {currentRef.relatedRefCodes.length > 0 && (
                <div className="stack-sm" style={{ paddingTop: '0.6rem', borderTop: '1px solid var(--border)' }}>
                  <strong className="small-text muted-text">Điều luật &amp; Công thức liên đới</strong>
                  <div className="toolbar-group" style={{ flexWrap: 'wrap', gap: '0.35rem' }}>
                    {currentRef.relatedRefCodes.map((relCode) => (
                      <button
                        key={relCode}
                        type="button"
                        className="kb-ref-chip"
                        onClick={() => handleOpenNestedCode(relCode)}
                      >
                        <BookMarked size={12} /> {relCode}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {backlinks &&
                (backlinks.lessons.length > 0 || backlinks.exercises.length > 0) && (
                  <div
                    className="stack-sm"
                    style={{
                      padding: '0.75rem',
                      borderRadius: '12px',
                      background: 'var(--surface-subtle)',
                      border: '1px solid var(--border)',
                    }}
                  >
                    <strong className="small-text">
                      <FileText size={13} style={{ verticalAlign: 'middle' }} /> Áp dụng trong (
                      {backlinks.lessons.length} lý thuyết · {backlinks.exercises.length} bài tập)
                    </strong>
                    {backlinks.lessons.slice(0, 3).map((l) => (
                      <button
                        key={l.id}
                        type="button"
                        className="kb-backlink-row"
                        onClick={() => {
                          onJumpToTopic?.(l.topicSlug);
                          onClose();
                        }}
                      >
                        <span>[Lý thuyết] {l.title}</span>
                        <ArrowRight size={13} />
                      </button>
                    ))}
                    {backlinks.exercises.slice(0, 4).map((ex) => (
                      <button
                        key={ex.id}
                        type="button"
                        className="kb-backlink-row"
                        onClick={() => {
                          onJumpToTopic?.(ex.topicSlug);
                          onClose();
                        }}
                      >
                        <span>
                          [{ex.type === 'mcq' ? 'MCQ' : 'Tự luận'}] {ex.preview}
                        </span>
                        <ArrowRight size={13} />
                      </button>
                    ))}
                  </div>
                )}
            </>
          ) : (
            <div className="card stack-md" style={{ padding: '1.25rem', textAlign: 'center' }}>
              <p className="muted-text">
                Mã trích dẫn <code>{activeCode}</code> chưa có nội dung trong kho tra cứu.
              </p>
              {onCreateMissingReference && activeCode && (
                <div>
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={() => onCreateMissingReference(activeCode)}
                  >
                    <Plus size={14} /> Tạo nhanh thẻ tra cứu "{activeCode}"
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </aside>
    </div>,
    document.body
  );
};
