import React, { useEffect, useState } from 'react';
import { Maximize2, Minimize2 } from 'lucide-react';

interface FocusExpandBoxProps {
  title: string;
  subtitle?: string;
  className?: string;
  headerActions?: React.ReactNode;
  triggerLabel?: string;
  /** Optional render prop so headers inside cards can place the expand button anywhere cleanly */
  children:
    | React.ReactNode
    | ((opts: { isExpanded: boolean; toggleExpand: () => void; expandButton: React.ReactNode }) => React.ReactNode);
}

/**
 * Wraps any functional block or tab section so users can click "Mở to"
 * to expand it full-screen and focus exclusively on that part without losing state.
 */
export const FocusExpandBox: React.FC<FocusExpandBoxProps> = ({
  title,
  subtitle,
  className = '',
  headerActions,
  triggerLabel = 'Mở to',
  children,
}) => {
  const [isExpanded, setIsExpanded] = useState(false);

  useEffect(() => {
    if (!isExpanded) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        setIsExpanded(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isExpanded]);

  const toggleExpand = () => setIsExpanded((v) => !v);

  const expandButton = (
    <button
      type="button"
      className={`btn btn-secondary btn-sm focus-expand-trigger ${isExpanded ? 'is-active' : ''}`}
      onClick={toggleExpand}
      title={isExpanded ? 'Thu gọn (Esc)' : 'Mở to để tập trung vào phần này'}
    >
      {isExpanded ? <Minimize2 size={14} /> : <Maximize2 size={14} />}
      <span>{isExpanded ? 'Thu gọn' : triggerLabel}</span>
    </button>
  );

  return (
    <div className={`focus-expand-box ${isExpanded ? 'is-expanded' : ''} ${className}`.trim()}>
      {isExpanded && (
        <div className="focus-expand-topbar">
          <div className="focus-expand-title-wrap">
            <strong>{title}</strong>
            {subtitle && <span className="small-text muted-text">{subtitle}</span>}
          </div>
          <div className="toolbar-group">
            {headerActions}
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => setIsExpanded(false)}
              title="Thu gọn về màn hình chính (Esc)"
            >
              <Minimize2 size={14} /> Thu gọn <code>Esc</code>
            </button>
          </div>
        </div>
      )}

      <div className="focus-expand-body">
        {typeof children === 'function'
          ? children({ isExpanded, toggleExpand, expandButton })
          : (
            <>
              {!isExpanded && (
                <div className="focus-expand-corner-bar">{expandButton}</div>
              )}
              {children}
            </>
          )}
      </div>
    </div>
  );
};
