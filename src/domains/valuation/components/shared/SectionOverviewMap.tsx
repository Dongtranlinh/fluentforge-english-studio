import React, { useState } from 'react';
import { ChevronDown, ChevronUp, Map as MapIcon } from 'lucide-react';

export interface OverviewMapRow {
  part: string;
  anchorId: string;
  title: string;
  summary?: string;
  badge?: string;
  badgeTone?: 'law' | 'ex' | 'neutral';
  focusNote: string;
}

interface SectionOverviewMapProps {
  anchorId?: string;
  title?: string;
  subtitle?: string;
  rows: OverviewMapRow[];
  onJump: (anchorId: string) => void;
  defaultCollapsed?: boolean;
}

export const SectionOverviewMap: React.FC<SectionOverviewMapProps> = ({
  anchorId = 'sec-overview-map',
  title = 'Bản đồ tổng quan',
  subtitle = 'Bấm vào từng hàng để nhảy thẳng tới phần nội dung tương ứng.',
  rows,
  onJump,
  defaultCollapsed = false,
}) => {
  const [collapsed, setCollapsed] = useState(defaultCollapsed);

  if (rows.length === 0) return null;

  return (
    <section id={anchorId} className="card val-map-card val-nav-anchor stack-sm">
      <div className="toolbar-row" style={{ flexWrap: 'wrap', gap: '0.5rem' }}>
        <div className="toolbar-group" style={{ gap: '0.45rem' }}>
          <MapIcon size={16} style={{ color: 'var(--primary)' }} />
          <div>
            <strong style={{ fontSize: '0.96rem' }}>
              {title} ({rows.length} mục)
            </strong>
            <div className="small-text muted-text" style={{ fontSize: '0.78rem' }}>
              {subtitle}
            </div>
          </div>
        </div>
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          onClick={() => setCollapsed((v) => !v)}
        >
          {collapsed ? <ChevronDown size={14} /> : <ChevronUp size={14} />}
          {collapsed ? 'Mở bản đồ' : 'Thu gọn'}
        </button>
      </div>

      {!collapsed && (
        <div className="val-map-table-wrap">
          <table className="val-map-table">
            <thead>
              <tr>
                <th style={{ width: '68px' }}>Phần</th>
                <th>Nội dung</th>
                <th style={{ width: '210px' }}>Trọng tâm / Khi cần xem</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => {
                const badgeClass =
                  row.badgeTone === 'law'
                    ? 'val-map-badge is-law'
                    : row.badgeTone === 'ex'
                      ? 'val-map-badge is-ex'
                      : 'val-map-badge';
                return (
                  <tr
                    key={`${row.part}-${row.anchorId}`}
                    className="val-map-row"
                    onClick={() => onJump(row.anchorId)}
                    title={`Nhảy tới: ${row.title}`}
                  >
                    <td>
                      <strong>{row.part}</strong>
                    </td>
                    <td>
                      <div style={{ fontWeight: 600 }}>
                        {row.title}
                        {row.badge && <span className={badgeClass}>{row.badge}</span>}
                      </div>
                      {row.summary && (
                        <div className="small-text muted-text" style={{ marginTop: '0.12rem' }}>
                          {row.summary}
                        </div>
                      )}
                    </td>
                    <td>
                      <strong>{row.focusNote}</strong>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
};
