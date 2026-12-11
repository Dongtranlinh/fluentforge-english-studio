import React from 'react';
import { BookOpenCheck, Scale } from 'lucide-react';
import { DomainId, usePlatform } from '../PlatformContext';

interface StudioSwitcherProps {
  compact?: boolean;
  className?: string;
}

const DOMAIN_ITEMS: Array<{
  id: DomainId;
  label: string;
  shortLabel: string;
  shortcut: string;
  icon: React.ReactNode;
}> = [
  {
    id: 'english',
    label: 'Tiếng Anh',
    shortLabel: 'Tiếng Anh',
    shortcut: 'Alt+1',
    icon: <BookOpenCheck size={14} />,
  },
  {
    id: 'valuation',
    label: 'Định giá',
    shortLabel: 'Định giá',
    shortcut: 'Alt+2',
    icon: <Scale size={14} />,
  },
];

export const StudioSwitcher: React.FC<StudioSwitcherProps> = ({
  compact = false,
  className = '',
}) => {
  const { activeDomain, setActiveDomain } = usePlatform();

  return (
    <div
      className={className}
      role="tablist"
      aria-label="Chuyển phân hệ học tập"
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: '3px',
        padding: '3px',
        borderRadius: '12px',
        background: 'var(--surface-subtle)',
        border: '1px solid var(--border)',
        flexShrink: 0,
      }}
    >
      {DOMAIN_ITEMS.map((item) => {
        const isActive = activeDomain === item.id;
        return (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={isActive}
            title={`Chuyển sang phân hệ ${item.label} (${item.shortcut})`}
            onClick={() => setActiveDomain(item.id)}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.36rem',
              padding: compact ? '0.32rem 0.62rem' : '0.4rem 0.72rem',
              borderRadius: '9px',
              border: isActive ? '1px solid var(--border-strong)' : '1px solid transparent',
              background: isActive ? 'var(--surface)' : 'transparent',
              color: isActive ? 'var(--text)' : 'var(--text-muted)',
              fontWeight: isActive ? 700 : 600,
              fontSize: compact ? '0.78rem' : '0.82rem',
              cursor: 'pointer',
              boxShadow: isActive ? 'var(--shadow-sm)' : 'none',
              transition: 'all 0.14s ease',
              whiteSpace: 'nowrap',
            }}
          >
            {item.icon}
            <span>{compact ? item.shortLabel : item.label}</span>
          </button>
        );
      })}
    </div>
  );
};
