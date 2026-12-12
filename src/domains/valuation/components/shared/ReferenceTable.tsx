import React, { useMemo, useState } from 'react';
import { BookMarked, FileText, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { MarkdownLatexView } from '../../../../engines/knowledge/components/MarkdownLatexView';
import { KbRefType } from '../../../../engines/knowledge/types';
import { resolveLegalFullText } from '../../legalFullTextRegistry';
import { useValuation } from '../../ValuationContext';
import { matchesSearchRef, REF_TYPE_SHORT, shortTitle } from './navHelpers';
import { OverviewMapRow, SectionOverviewMap } from './SectionOverviewMap';
import { jumpToAnchor, SideNavGroup, SideNavPortal } from './SideNavPortal';
import { normalizeViSearch } from '../../../../engines/knowledge/searchIndex';

const TYPE_META: Record<KbRefType, { label: string; pillClass: string }> = {
  law: { label: 'Luật', pillClass: 'pill-teal' },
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
  const [showAll, setShowAll] = useState(false);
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

  const hasActiveFilter =
    Boolean(search.trim()) || typeFilter !== 'all' || docFilter !== 'all' || showAll;

  const filtered = useMemo(() => {
    const q = normalizeViSearch(search);
    return scopedRefs.filter((r) => {
      if (typeFilter !== 'all' && r.refType !== typeFilter) return false;
      if (docFilter !== 'all' && r.docNumber !== docFilter) return false;
      return matchesSearchRef(r, q);
    });
  }, [scopedRefs, typeFilter, docFilter, search]);

  const displayedRefs = hasActiveFilter ? filtered : [];

  const { mapRows, navGroups } = useMemo(() => {
    const sourceList = hasActiveFilter ? filtered : scopedRefs;
    const rows: OverviewMapRow[] = [];
    const groups: SideNavGroup[] = [
      { anchorId: 'sec-overview-map', label: 'Bản đồ tổng quan' },
    ];

    let gIdx = 0;
    for (const t of allowedTypes) {
      const items = sourceList.filter((r) => r.refType === t);
      if (items.length === 0) continue;
      gIdx += 1;
      const gNum = gIdx;
      groups.push({
        anchorId: `ref-card-${items[0].id}`,
        label: `${gNum}. ${TYPE_META[t].label}`,
        count: items.length,
        items: items.map((r, i) => ({
          anchorId: `ref-card-${r.id}`,
          num: `${gNum}.${i + 1}`,
          label: shortTitle(r.title, 42),
          badge: r.symbolNotation || REF_TYPE_SHORT[r.refType],
        })),
      });

      items.forEach((r, i) => {
        rows.push({
          part: `${gNum}.${i + 1}`,
          anchorId: `ref-card-${r.id}`,
          title: r.title,
          summary: shortTitle(r.summaryMd, 115),
          badge: r.symbolNotation || r.docNumber || TYPE_META[t].label,
          badgeTone: groupMode === 'law' ? 'law' : 'neutral',
          focusNote:
            groupMode === 'law'
              ? r.docNumber || TYPE_META[t].label
              : TYPE_META[t].label,
        });
      });
    }

    return { mapRows: rows, navGroups: groups };
  }, [allowedTypes, filtered, scopedRefs, hasActiveFilter, groupMode]);

  const handleJumpToRef = (anchorId: string) => {
    if (anchorId.startsWith('ref-card-')) {
      const refId = anchorId.slice('ref-card-'.length);
      setExpandedId(refId);
      if (!hasActiveFilter) {
        setShowAll(true);
      }
      window.setTimeout(() => jumpToAnchor(anchorId), 60);
    }
  };

  const sideControls = (
    <>
      <div className="val-side-section-label">Loại thẻ tra cứu</div>
      <div className="val-side-pill-grid">
        <button
          type="button"
          className={`val-side-pill ${typeFilter === 'all' ? 'active' : ''}`}
          onClick={() => setTypeFilter('all')}
        >
          Tất cả ({scopedRefs.length})
        </button>
        {allowedTypes.map((t) => (
          <button
            key={t}
            type="button"
            className={`val-side-pill ${typeFilter === t ? 'active' : ''}`}
            onClick={() => setTypeFilter(t)}
          >
            {TYPE_META[t].label}
          </button>
        ))}
      </div>

      {groupMode === 'law' && distinctDocs.length > 0 && (
        <select
          value={docFilter}
          onChange={(e) => setDocFilter(e.target.value)}
          style={{ width: '100%', padding: '0.38rem 0.55rem', fontSize: '0.78rem' }}
        >
          <option value="all">Mọi văn bản ({distinctDocs.length})</option>
          {distinctDocs.map((d) => (
            <option key={d} value={d}>
              {d}
            </option>
          ))}
        </select>
      )}

      <button
        type="button"
        className={`val-side-pill ${showAll ? 'active' : ''}`}
        onClick={() => setShowAll((v) => !v)}
      >
        {showAll ? 'Thu gọn danh sách thẻ' : `Hiện toàn bộ (${scopedRefs.length} thẻ)`}
      </button>
    </>
  );

  return (
    <div className="stack-md">
      <SideNavPortal
        searchQuery={search}
        onSearchChange={setSearch}
        searchPlaceholder={
          groupMode === 'law'
            ? 'Tìm văn bản, điều luật...'
            : 'Tìm ký hiệu (PV, IO), công thức...'
        }
        controls={sideControls}
        groups={navGroups}
        onSelectAnchor={handleJumpToRef}
      />

      <div className="card stack-sm" style={{ padding: '1.1rem 1.25rem' }}>
        <div className="toolbar-row" style={{ flexWrap: 'wrap', gap: '0.6rem' }}>
          <div>
            <h3>{title}</h3>
            <p className="small-text muted-text">{subtitle}</p>
          </div>
          <div className="toolbar-group" style={{ gap: '0.45rem' }}>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => setShowAll((v) => !v)}
            >
              {showAll ? 'Ẩn bớt danh sách' : `Mở toàn bộ (${scopedRefs.length})`}
            </button>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => openCrudEditor({ kind: 'reference', presetGroup: groupMode })}
            >
              <Plus size={15} /> + Add Data
            </button>
          </div>
        </div>
      </div>

      <SectionOverviewMap
        title={
          groupMode === 'law'
            ? 'Bản đồ Văn bản Pháp luật & Chuẩn mực'
            : 'Bản đồ Nguyên lý, Công thức & Ký hiệu'
        }
        subtitle="Bấm vào từng dòng để mở chi tiết thẻ hoặc dùng thanh Mục lục cố định bên trái."
        rows={mapRows}
        onJump={handleJumpToRef}
      />

      {!hasActiveFilter ? (
        <div className="card stack-sm" style={{ padding: '1.15rem' }}>
          <div className="toolbar-row" style={{ flexWrap: 'wrap', gap: '0.5rem' }}>
            <span className="small-text muted-text">
              Chọn dòng trên <strong>Bản đồ tổng quan</strong>, gõ ô tìm kiếm bên trái (phím <code>/</code>) hoặc bấm <strong>Mở toàn bộ ({scopedRefs.length})</strong> để xem chi tiết từng thẻ.
            </span>
          </div>
          <div className="toolbar-group" style={{ flexWrap: 'wrap', gap: '0.4rem' }}>
            {scopedRefs.slice(0, 10).map((r) => (
              <button
                key={r.id}
                type="button"
                className="kb-ref-chip"
                onClick={() => handleJumpToRef(`ref-card-${r.id}`)}
              >
                <Search size={11} />{' '}
                {r.symbolNotation
                  ? `${r.symbolNotation} (${r.code})`
                  : r.docNumber
                    ? `${r.docNumber} · ${r.code}`
                    : r.code}
              </button>
            ))}
          </div>
        </div>
      ) : displayedRefs.length === 0 ? (
        <div className="card" style={{ padding: '2rem', textAlign: 'center' }}>
          <p className="muted-text">
            Không tìm thấy mục tra cứu nào khớp "{search || typeFilter}". Bấm{' '}
            <strong>+ Add Data</strong> để thêm mới ngay tại đây.
          </p>
        </div>
      ) : (
        <div className="stack-sm">
          {displayedRefs.map((ref) => {
            const isExpanded = expandedId === ref.id;
            const backlinks = backlinkMap.get(ref.code);
            const usageCount =
              (backlinks?.lessons.length ?? 0) + (backlinks?.exercises.length ?? 0);

            return (
              <div
                key={ref.id}
                id={`ref-card-${ref.id}`}
                className="card stack-sm val-nav-anchor"
                style={{ padding: '1rem 1.15rem' }}
              >
                <div
                  className="toolbar-row"
                  style={{ alignItems: 'flex-start', gap: '0.75rem', flexWrap: 'wrap' }}
                >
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
