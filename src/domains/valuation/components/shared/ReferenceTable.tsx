import React, { useMemo, useState } from 'react';
import { BookMarked, FileText, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { MarkdownLatexView } from '../../../../engines/knowledge/components/MarkdownLatexView';
import { normalizeViSearch } from '../../../../engines/knowledge/searchIndex';
import { KbRefType } from '../../../../engines/knowledge/types';
import { resolveLegalFullText } from '../../legalFullTextRegistry';
import { useValuation } from '../../ValuationContext';

const TYPE_META: Record<KbRefType, { label: string; pillClass: string }> = {
  law: { label: 'Luật Giá', pillClass: 'pill-teal' },
  decree: { label: 'Nghị định', pillClass: '' },
  circular: { label: 'Thông tư BTC', pillClass: 'pill-teal' },
  standard: { label: 'Chuẩn mực TĐGVN', pillClass: 'pill-amber' },
  principle: { label: 'Nguyên lý', pillClass: 'pill-teal' },
  formula: { label: 'Công thức', pillClass: 'pill-amber' },
  symbol: { label: 'Ký hiệu', pillClass: '' },
};

interface ReferenceTableProps {
  groupMode: 'law' | 'foundation';
  allowedTypes: KbRefType[];
  title: string;
  subtitle: string;
}

export const ReferenceTable: React.FC<ReferenceTableProps> = ({
  groupMode,
  allowedTypes,
  title,
  subtitle,
}) => {
  const {
    references,
    backlinkMap,
    openQuickRef,
    openFullLegalDoc,
    openCrudEditor,
    deleteReference,
  } = useValuation();

  const [typeFilter, setTypeFilter] = useState<KbRefType | 'all'>('all');
  const [docFilter, setDocFilter] = useState<string>('all');
  const [search, setSearch] = useState('');
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const scopedRefs = useMemo(
    () => references.filter((r) => allowedTypes.includes(r.refType)),
    [references, allowedTypes]
  );

  const distinctDocs = useMemo(() => {
    const docs = new Set<string>();
    for (const r of scopedRefs) {
      if (r.docNumber?.trim()) docs.add(r.docNumber.trim());
    }
    return Array.from(docs);
  }, [scopedRefs]);

  const hasActiveSearch =
    Boolean(search.trim()) || typeFilter !== 'all' || docFilter !== 'all';

  const filtered = useMemo(() => {
    if (!hasActiveSearch) return [];
    const q = normalizeViSearch(search);
    return scopedRefs.filter((r) => {
      if (typeFilter !== 'all' && r.refType !== typeFilter) return false;
      if (docFilter !== 'all' && r.docNumber !== docFilter) return false;
      if (!q) return true;
      return normalizeViSearch(
        `${r.code} ${r.symbolNotation} ${r.docNumber} ${r.title} ${r.summaryMd} ${r.contentMd} ${r.tags.join(' ')}`
      ).includes(q);
    });
  }, [scopedRefs, typeFilter, docFilter, search, hasActiveSearch]);

  const suggestionChips = useMemo(() => {
    return scopedRefs.slice(0, 8).map((r) => ({
      code: r.code,
      label: r.symbolNotation ? `${r.symbolNotation} (${r.code})` : r.docNumber ? `${r.docNumber} · ${r.code}` : r.code,
    }));
  }, [scopedRefs]);

  return (
    <div className="stack-md">
      <div className="card stack-md" style={{ padding: '1.15rem' }}>
        <div className="toolbar-row" style={{ flexWrap: 'wrap', gap: '0.6rem' }}>
          <div>
            <h3>{title}</h3>
            <p className="small-text muted-text">{subtitle}</p>
          </div>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={() => openCrudEditor({ kind: 'reference', presetGroup: groupMode })}
          >
            <Plus size={15} /> + Add Data
          </button>
        </div>

        <div className="toolbar-row" style={{ flexWrap: 'wrap', gap: '0.5rem' }}>
          <div className="segmented" style={{ flexWrap: 'wrap' }}>
            <button
              type="button"
              className={typeFilter === 'all' ? 'active' : ''}
              onClick={() => setTypeFilter('all')}
            >
              Tất cả ({scopedRefs.length})
            </button>
            {allowedTypes.map((t) => (
              <button
                key={t}
                type="button"
                className={typeFilter === t ? 'active' : ''}
                onClick={() => setTypeFilter(t)}
              >
                {TYPE_META[t].label}
              </button>
            ))}
          </div>

          <div className="toolbar-group" style={{ flexWrap: 'wrap', gap: '0.45rem', flex: 1, justifyContent: 'flex-end' }}>
            {groupMode === 'law' && distinctDocs.length > 0 && (
              <select
                value={docFilter}
                onChange={(e) => setDocFilter(e.target.value)}
                style={{ width: 'auto', minWidth: '170px', padding: '0.42rem 0.7rem', fontSize: '0.83rem' }}
              >
                <option value="all">Mọi văn bản ({distinctDocs.length})</option>
                {distinctDocs.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            )}
            <div className="topbar-search" style={{ minWidth: '220px' }}>
              <Search size={14} className="muted-text" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={
                  groupMode === 'law'
                    ? 'Lọc theo mã, số thông tư, nội dung...'
                    : 'Lọc theo ký hiệu (PV, IO, Re), công thức...'
                }
              />
            </div>
          </div>
        </div>
      </div>

      {!hasActiveSearch ? (
        <div className="card stack-md" style={{ padding: '1.5rem' }}>
          <div className="stack-xs">
            <strong>Gợi ý tra cứu nhanh ({scopedRefs.length} mục sẵn sàng trong kho)</strong>
            <p className="small-text muted-text">
              Gõ từ khóa (có dấu hoặc không dấu), số văn bản, ký hiệu hoặc bấm vào gợi ý bên dưới để hiển thị kết quả — giao diện mặc định giữ gọn để bạn tra cứu tập trung.
            </p>
          </div>
          {suggestionChips.length > 0 && (
            <div className="toolbar-group" style={{ flexWrap: 'wrap', gap: '0.4rem' }}>
              {suggestionChips.map((chip) => (
                <button
                  key={chip.code}
                  type="button"
                  className="kb-ref-chip"
                  onClick={() => setSearch(chip.code)}
                >
                  <Search size={11} /> {chip.label}
                </button>
              ))}
            </div>
          )}
        </div>
      ) : filtered.length === 0 ? (
        <div className="card" style={{ padding: '2rem', textAlign: 'center' }}>
          <p className="muted-text">
            Không tìm thấy mục tra cứu nào khớp "{search || typeFilter}". Bấm <strong>+ Add Data</strong> để thêm mới ngay tại đây.
          </p>
        </div>
      ) : (
        <div className="stack-sm">
          {filtered.map((ref) => {
            const isExpanded = expandedId === ref.id;
            const backlinks = backlinkMap.get(ref.code);
            const usageCount =
              (backlinks?.lessons.length ?? 0) + (backlinks?.exercises.length ?? 0);

            return (
              <div key={ref.id} className="card stack-sm" style={{ padding: '1rem 1.15rem' }}>
                <div className="toolbar-row" style={{ alignItems: 'flex-start', gap: '0.75rem', flexWrap: 'wrap' }}>
                  <div className="stack-xs" style={{ flex: 1, minWidth: '240px' }}>
                    <div className="toolbar-group" style={{ flexWrap: 'wrap', gap: '0.35rem' }}>
                      <span className={`pill ${TYPE_META[ref.refType]?.pillClass ?? ''}`}>
                        {TYPE_META[ref.refType]?.label ?? ref.refType}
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
                      {usageCount > 0 && (
                        <span className="small-text muted-text">
                          · Gắn trong {usageCount} bài học/bài tập
                        </span>
                      )}
                    </div>
                    <h4
                      style={{ fontSize: '1rem', cursor: 'pointer' }}
                      onClick={() => setExpandedId(isExpanded ? null : ref.id)}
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
                      onClick={() => setExpandedId(isExpanded ? null : ref.id)}
                    >
                      {isExpanded ? 'Thu gọn' : 'Chi tiết'}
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
                        if (window.confirm(`Xóa thẻ tra cứu "${ref.code}"?`)) {
                          void deleteReference(ref.id);
                        }
                      }}
                    >
                      <Trash2 size={13} /> Xóa
                    </button>
                  </div>
                </div>

                {ref.summaryMd && (
                  <div
                    style={{
                      padding: '0.65rem 0.85rem',
                      borderRadius: '10px',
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

                {isExpanded && ref.contentMd && (
                  <div style={{ paddingTop: '0.45rem', borderTop: '1px solid var(--border)' }}>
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
    </div>
  );
};
