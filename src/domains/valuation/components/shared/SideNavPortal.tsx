import React, { useEffect, useMemo, useRef, useState } from 'react';
import ReactDOM from 'react-dom';
import { ChevronDown, ChevronRight, ListTree, Search, X } from 'lucide-react';
import { useValuation } from '../../ValuationContext';

export interface SideNavSubItem {
  anchorId: string;
  num?: string;
  label: string;
  badge?: string;
}

export interface SideNavGroup {
  anchorId: string;
  label: string;
  count?: number;
  items?: SideNavSubItem[];
}

interface SideNavPortalProps {
  searchQuery: string;
  onSearchChange: (q: string) => void;
  searchPlaceholder?: string;
  controls?: React.ReactNode;
  groups: SideNavGroup[];
  onSelectAnchor?: (anchorId: string) => void;
}

export function jumpToAnchor(anchorId: string): void {
  const el = document.getElementById(anchorId);
  if (el) {
    el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
}

export const SideNavPortal: React.FC<SideNavPortalProps> = ({
  searchQuery,
  onSearchChange,
  searchPlaceholder = 'Tìm từ khóa...',
  controls,
  groups,
  onSelectAnchor,
}) => {
  const { sidebarNavHost } = useValuation();
  const [activeAnchor, setActiveAnchor] = useState<string>('');
  const [mobileOpen, setMobileOpen] = useState(false);
  const desktopInputRef = useRef<HTMLInputElement | null>(null);
  const mobileInputRef = useRef<HTMLInputElement | null>(null);

  const allAnchorIds = useMemo(() => {
    const ids: string[] = [];
    for (const g of groups) {
      ids.push(g.anchorId);
      if (g.items) {
        for (const item of g.items) ids.push(item.anchorId);
      }
    }
    return ids;
  }, [groups]);

  // '/' keyboard shortcut focuses the active search input
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== '/' || e.ctrlKey || e.metaKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }
      e.preventDefault();
      if (desktopInputRef.current && desktopInputRef.current.offsetParent !== null) {
        desktopInputRef.current.focus();
      } else {
        setMobileOpen(true);
        window.setTimeout(() => mobileInputRef.current?.focus(), 40);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  // Scroll-spy for visible anchors
  useEffect(() => {
    if (allAnchorIds.length === 0 || typeof IntersectionObserver === 'undefined') return;

    const visibleMap = new Map<string, number>();
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            visibleMap.set(entry.target.id, entry.boundingClientRect.top);
          } else {
            visibleMap.delete(entry.target.id);
          }
        }
        if (visibleMap.size > 0) {
          let bestId = '';
          let bestTop = Infinity;
          for (const [id, top] of visibleMap.entries()) {
            const score = Math.abs(top - 90);
            if (score < bestTop) {
              bestTop = score;
              bestId = id;
            }
          }
          if (bestId) setActiveAnchor(bestId);
        }
      },
      { rootMargin: '-72px 0px -65% 0px', threshold: [0, 0.25] }
    );

    for (const id of allAnchorIds) {
      const el = document.getElementById(id);
      if (el) observer.observe(el);
    }

    return () => observer.disconnect();
  }, [allAnchorIds]);

  const handleSelect = (anchorId: string, closeMobile = false) => {
    setActiveAnchor(anchorId);
    onSelectAnchor?.(anchorId);
    if (closeMobile) setMobileOpen(false);
    window.setTimeout(() => jumpToAnchor(anchorId), 20);
  };

  const renderPanelContent = (isMobile: boolean) => (
    <>
      <div className="val-side-search">
        <Search size={13} className="muted-text" style={{ flexShrink: 0 }} />
        <input
          ref={isMobile ? mobileInputRef : desktopInputRef}
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder={searchPlaceholder}
          aria-label={searchPlaceholder}
        />
        {searchQuery ? (
          <button
            type="button"
            className="icon-btn"
            style={{ padding: '0.1rem' }}
            onClick={() => onSearchChange('')}
            aria-label="Xóa từ khóa"
          >
            <X size={12} />
          </button>
        ) : (
          !isMobile && <kbd className="val-side-search-kbd">/</kbd>
        )}
      </div>

      {controls && <div className="val-side-controls">{controls}</div>}

      {groups.length > 0 && (
        <div className="stack-xs">
          <div className="val-side-section-label">MỤC LỤC</div>
          <div className="val-toc-list">
            {groups.map((group) => (
              <div key={group.anchorId} className="stack-xs" style={{ gap: '0.12rem' }}>
                <button
                  type="button"
                  className={`val-toc-group-btn ${
                    activeAnchor === group.anchorId ? 'active' : ''
                  }`}
                  onClick={() => handleSelect(group.anchorId, isMobile)}
                >
                  <span>{group.label}</span>
                  {group.count !== undefined && (
                    <span className="nav-badge" style={{ fontSize: '0.68rem' }}>
                      {group.count}
                    </span>
                  )}
                </button>

                {group.items && group.items.length > 0 && (
                  <div className="val-toc-sublist">
                    {group.items.map((item) => (
                      <button
                        key={item.anchorId}
                        type="button"
                        className={`val-toc-subbtn ${
                          activeAnchor === item.anchorId ? 'active' : ''
                        }`}
                        onClick={() => handleSelect(item.anchorId, isMobile)}
                      >
                        {item.num && <span className="val-toc-num">{item.num}</span>}
                        <span style={{ flex: 1 }}>
                          {item.label}
                          {item.badge && (
                            <span className="val-map-badge">{item.badge}</span>
                          )}
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </>
  );

  return (
    <>
      {sidebarNavHost && ReactDOM.createPortal(renderPanelContent(false), sidebarNavHost)}

      <div className="val-mobile-nav-wrap">
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          style={{ width: '100%', justifyContent: 'space-between' }}
          onClick={() => setMobileOpen((v) => !v)}
        >
          <span className="toolbar-group" style={{ gap: '0.4rem' }}>
            <ListTree size={15} />
            <span>Bộ lọc, Tìm kiếm &amp; Mục lục ({allAnchorIds.length})</span>
          </span>
          {mobileOpen ? <ChevronDown size={15} /> : <ChevronRight size={15} />}
        </button>

        {mobileOpen && (
          <div className="val-mobile-nav-panel">{renderPanelContent(true)}</div>
        )}
      </div>
    </>
  );
};
