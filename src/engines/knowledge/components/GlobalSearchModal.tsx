import React, { useEffect, useMemo, useRef, useState } from 'react';
import ReactDOM from 'react-dom';
import { ArrowRight, BookMarked, Search, X } from 'lucide-react';
import { OVERLAY_PRIORITY, useEscapeLayer } from '../../../core/overlayStack';
import { GlobalSearchHit, runKnowledgeSearch } from '../searchIndex';
import { KbExercise, KbLesson, KbReference, KbTopic } from '../types';

interface GlobalSearchModalProps {
  isOpen: boolean;
  onClose: () => void;
  topics: KbTopic[];
  references: KbReference[];
  lessons: KbLesson[];
  exercises: KbExercise[];
  onSelectHit: (hit: GlobalSearchHit) => void;
}

export const GlobalSearchModal: React.FC<GlobalSearchModalProps> = ({
  isOpen,
  onClose,
  topics,
  references,
  lessons,
  exercises,
  onSelectHit,
}) => {
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEscapeLayer(isOpen, onClose, OVERLAY_PRIORITY.commandPalette);

  useEffect(() => {
    if (isOpen) {
      setQuery('');
      setActiveIndex(0);
      window.setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [isOpen]);

  const hits = useMemo(
    () =>
      runKnowledgeSearch({
        query,
        topics,
        references,
        lessons,
        exercises,
        limit: 24,
      }),
    [query, topics, references, lessons, exercises]
  );

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  if (!isOpen || typeof document === 'undefined') return null;

  return ReactDOM.createPortal(
    <div
      className="modal-backdrop"
      style={{ zIndex: 'var(--z-command-palette, 1400)', alignItems: 'flex-start', paddingTop: '8vh' }}
      onClick={onClose}
    >
      <div
        className="card stack-sm"
        style={{ width: '100%', maxWidth: '640px', padding: '1rem' }}
        onClick={(e) => e.stopPropagation()}
      >
        <div
          className="toolbar-row"
          style={{
            gap: '0.6rem',
            paddingBottom: '0.65rem',
            borderBottom: '1px solid var(--border)',
          }}
        >
          <Search size={18} className="muted-text" />
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'ArrowDown') {
                e.preventDefault();
                setActiveIndex((i) => (hits.length ? (i + 1) % hits.length : 0));
              } else if (e.key === 'ArrowUp') {
                e.preventDefault();
                setActiveIndex((i) => (hits.length ? (i - 1 + hits.length) % hits.length : 0));
              } else if (e.key === 'Enter' && hits[activeIndex]) {
                e.preventDefault();
                onSelectHit(hits[activeIndex]);
                onClose();
              }
            }}
            placeholder="Tìm điều luật (tt32), ký hiệu (PV, PMT, Re), công thức, lý thuyết hoặc đề bài..."
            style={{ border: 'none', background: 'transparent', padding: '0.2rem', fontSize: '0.95rem', boxShadow: 'none' }}
          />
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Đóng">
            <X size={17} />
          </button>
        </div>

        <div style={{ maxHeight: '58dvh', overflowY: 'auto' }} className="stack-xs">
          {!query.trim() ? (
            <div style={{ padding: '1.25rem 0.5rem', textAlign: 'center' }} className="muted-text small-text">
              Gõ có dấu hoặc không dấu (VD: <code>khau hao</code>, <code>tt32</code>,{' '}
              <code>dong tien</code>, <code>wacc</code>) để tra cứu tức thời xuyên toàn bộ học liệu.
            </div>
          ) : hits.length === 0 ? (
            <div style={{ padding: '1.25rem 0.5rem', textAlign: 'center' }} className="muted-text small-text">
              Không tìm thấy kết quả khớp với "{query}".
            </div>
          ) : (
            hits.map((hit, idx) => (
              <button
                key={`${hit.kind}-${hit.id}`}
                type="button"
                className={`kb-search-hit ${idx === activeIndex ? 'is-active' : ''}`}
                onMouseEnter={() => setActiveIndex(idx)}
                onClick={() => {
                  onSelectHit(hit);
                  onClose();
                }}
              >
                <div style={{ textAlign: 'left', minWidth: 0, flex: 1 }}>
                  <div className="toolbar-group" style={{ gap: '0.4rem', marginBottom: '0.15rem' }}>
                    <span className="pill pill-teal">{hit.badge}</span>
                    <span className="small-text muted-text">{hit.subtitle}</span>
                  </div>
                  <div
                    style={{
                      fontWeight: 600,
                      fontSize: '0.88rem',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {hit.title}
                  </div>
                </div>
                {hit.kind === 'reference' ? <BookMarked size={15} /> : <ArrowRight size={15} />}
              </button>
            ))
          )}
        </div>
      </div>
    </div>,
    document.body
  );
};
