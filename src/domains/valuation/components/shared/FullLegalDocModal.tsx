import React, { useEffect, useMemo, useRef, useState } from 'react';
import ReactDOM from 'react-dom';
import {
  ChevronDown,
  ChevronUp,
  Download,
  ExternalLink,
  FileText,
  List,
  Search,
  X,
} from 'lucide-react';
import { OVERLAY_PRIORITY, useEscapeLayer } from '../../../../core/overlayStack';
import { normalizeViSearch } from '../../../../engines/knowledge/searchIndex';
import { getLegalFullTextUrl, LegalFullTextEntry } from '../../legalFullTextRegistry';

interface FullLegalDocModalProps {
  entry: LegalFullTextEntry | null;
  onClose: () => void;
}

interface TocItem {
  lineIndex: number;
  label: string;
  kind: 'chapter' | 'article';
}

const textCache = new Map<string, string>();

const CATEGORY_LABEL: Record<LegalFullTextEntry['category'], string> = {
  law: 'Văn bản Luật',
  decree: 'Nghị định Chính phủ',
  circular: 'Thông tư BTC (PDF gốc)',
};

export const FullLegalDocModal: React.FC<FullLegalDocModalProps> = ({ entry, onClose }) => {
  const [rawText, setRawText] = useState<string>('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeMatchIdx, setActiveMatchIdx] = useState(0);
  const [fontSize, setFontSize] = useState(14.5);
  const [showToc, setShowToc] = useState(true);
  const lineRefs = useRef<Map<number, HTMLDivElement>>(new Map());

  useEscapeLayer(Boolean(entry), onClose, OVERLAY_PRIORITY.editorModal);

  const docUrl = entry ? getLegalFullTextUrl(entry) : '';

  useEffect(() => {
    if (!entry) return;
    setSearchQuery('');
    setActiveMatchIdx(0);
    setError(null);

    if (entry.format !== 'text') {
      setRawText('');
      setLoading(false);
      return;
    }

    const cached = textCache.get(entry.id);
    if (cached !== undefined) {
      setRawText(cached);
      setLoading(false);
      return;
    }

    let cancelled = false;
    setLoading(true);
    fetch(docUrl)
      .then((res) => {
        if (!res.ok) throw new Error(`Không tải được tệp (${res.status})`);
        return res.text();
      })
      .then((txt) => {
        if (cancelled) return;
        textCache.set(entry.id, txt);
        setRawText(txt);
        setLoading(false);
      })
      .catch((err) => {
        if (cancelled) return;
        setError(err instanceof Error ? err.message : 'Lỗi tải văn bản toàn văn.');
        setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [entry, docUrl]);

  const lines = useMemo(() => (rawText ? rawText.split(/\r?\n/) : []), [rawText]);

  const tocItems = useMemo<TocItem[]>(() => {
    const items: TocItem[] = [];
    for (let i = 0; i < lines.length; i += 1) {
      const t = lines[i].trim();
      if (/^(Chương|PHỤ LỤC|Mẫu số)\s+[IVXLC0-9]+/i.test(t) || /^Phần thứ\s+/i.test(t)) {
        const nextLine = lines[i + 1]?.trim();
        const label =
          t.length < 22 && nextLine && !/^Điều\s+\d+/i.test(nextLine)
            ? `${t}: ${nextLine}`
            : t;
        items.push({ lineIndex: i, label: label.slice(0, 90), kind: 'chapter' });
      } else if (/^Điều\s+\d+[a-z]?[.:]/i.test(t)) {
        items.push({ lineIndex: i, label: t.slice(0, 95), kind: 'article' });
      }
    }
    return items;
  }, [lines]);

  const matchIndices = useMemo(() => {
    const q = normalizeViSearch(searchQuery);
    if (!q || lines.length === 0) return [];
    const hits: number[] = [];
    for (let i = 0; i < lines.length; i += 1) {
      if (normalizeViSearch(lines[i]).includes(q)) {
        hits.push(i);
      }
    }
    return hits;
  }, [lines, searchQuery]);

  useEffect(() => {
    setActiveMatchIdx(0);
  }, [searchQuery]);

  const scrollToLine = (lineIdx: number) => {
    const el = lineRefs.current.get(lineIdx);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  };

  useEffect(() => {
    if (matchIndices.length > 0 && activeMatchIdx < matchIndices.length) {
      scrollToLine(matchIndices[activeMatchIdx]);
    }
  }, [activeMatchIdx, matchIndices]);

  if (!entry || typeof document === 'undefined') return null;

  const activeMatchLine = matchIndices[activeMatchIdx];
  const matchSet = new Set(matchIndices);

  return ReactDOM.createPortal(
    <div className="val-fulldoc-backdrop" onClick={onClose}>
      <div
        className="val-fulldoc-modal"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label={entry.officialTitle}
      >
        {/* Header */}
        <div className="val-fulldoc-header">
          <div className="stack-xs" style={{ minWidth: 0, flex: 1 }}>
            <div className="toolbar-group" style={{ flexWrap: 'wrap', gap: '0.35rem' }}>
              <span className="pill pill-teal">{CATEGORY_LABEL[entry.category]}</span>
              <span className="pill">{entry.docNumber}</span>
              <span className="pill pill-amber">Hiệu lực: {entry.effectiveDate}</span>
            </div>
            <h3 style={{ fontSize: '1.02rem', lineHeight: 1.35 }}>{entry.officialTitle}</h3>
          </div>

          <div className="toolbar-group" style={{ flexWrap: 'wrap', gap: '0.4rem' }}>
            {entry.format === 'text' && (
              <>
                <button
                  type="button"
                  className={`btn btn-sm ${showToc ? 'btn-primary' : 'btn-secondary'}`}
                  onClick={() => setShowToc((v) => !v)}
                  title="Ẩn/hiện Mục lục Chương & Điều"
                >
                  <List size={14} /> Mục lục ({tocItems.length})
                </button>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => setFontSize((s) => Math.max(12, s - 1))}
                  title="Thu nhỏ cỡ chữ"
                >
                  A-
                </button>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => setFontSize((s) => Math.min(20, s + 1))}
                  title="Phóng to cỡ chữ"
                >
                  A+
                </button>
              </>
            )}

            <a
              href={docUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-secondary btn-sm"
            >
              <ExternalLink size={14} /> Mở tab mới
            </a>
            <a href={docUrl} download={entry.fileName} className="btn btn-secondary btn-sm">
              <Download size={14} /> Tải về
            </a>
            <button type="button" className="icon-btn" onClick={onClose} aria-label="Đóng (Esc)">
              <X size={18} />
            </button>
          </div>
        </div>

        {/* Search toolbar for text documents */}
        {entry.format === 'text' && (
          <div className="val-fulldoc-searchbar">
            <div className="topbar-search" style={{ flex: 1, maxWidth: '480px' }}>
              <Search size={14} className="muted-text" />
              <input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Tìm điều khoản, từ khóa trong toàn văn (hỗ trợ không dấu)..."
              />
            </div>
            {searchQuery.trim() && (
              <div className="toolbar-group" style={{ gap: '0.35rem' }}>
                <span className="small-text muted-text">
                  {matchIndices.length > 0
                    ? `${activeMatchIdx + 1} / ${matchIndices.length} dòng khớp`
                    : '0 kết quả'}
                </span>
                <button
                  type="button"
                  className="icon-btn"
                  disabled={matchIndices.length === 0}
                  onClick={() =>
                    setActiveMatchIdx((idx) =>
                      idx <= 0 ? matchIndices.length - 1 : idx - 1
                    )
                  }
                  title="Kết quả trước"
                >
                  <ChevronUp size={15} />
                </button>
                <button
                  type="button"
                  className="icon-btn"
                  disabled={matchIndices.length === 0}
                  onClick={() =>
                    setActiveMatchIdx((idx) =>
                      idx >= matchIndices.length - 1 ? 0 : idx + 1
                    )
                  }
                  title="Kết quả tiếp theo"
                >
                  <ChevronDown size={15} />
                </button>
              </div>
            )}
          </div>
        )}

        {/* Body */}
        {entry.format === 'pdf' ? (
          <div className="val-fulldoc-pdf-wrap">
            <iframe
              src={docUrl}
              title={entry.officialTitle}
              className="val-fulldoc-iframe"
            />
          </div>
        ) : (
          <div className="val-fulldoc-split">
            {showToc && (
              <aside className="val-fulldoc-toc" aria-label="Mục lục văn bản">
                <div className="small-text muted-text" style={{ fontWeight: 700, padding: '0.35rem 0.5rem' }}>
                  <FileText size={13} style={{ verticalAlign: 'middle' }} /> Mục lục nhanh
                </div>
                {tocItems.length === 0 ? (
                  <span className="small-text muted-text" style={{ padding: '0.5rem' }}>
                    Đang đọc cấu trúc...
                  </span>
                ) : (
                  tocItems.map((item) => (
                    <button
                      key={item.lineIndex}
                      type="button"
                      className={`val-fulldoc-toc-item ${
                        item.kind === 'chapter' ? 'is-chapter' : ''
                      }`}
                      onClick={() => scrollToLine(item.lineIndex)}
                    >
                      {item.label}
                    </button>
                  ))
                )}
              </aside>
            )}

            <div className="val-fulldoc-body" style={{ fontSize: `${fontSize}px` }}>
              {loading && <p className="muted-text">Đang tải toàn văn văn bản gốc...</p>}
              {error && <p style={{ color: 'var(--rose)' }}>{error}</p>}
              {!loading &&
                !error &&
                lines.map((line, i) => {
                  const trimmed = line.trim();
                  if (!trimmed) return <div key={i} style={{ height: '0.5rem' }} />;
                  const isHeading =
                    /^(Chương|Mục|PHỤ LỤC|Mẫu số|Phần thứ)\s+/i.test(trimmed) ||
                    /^Điều\s+\d+[a-z]?[.:]/i.test(trimmed);
                  const isMatch = matchSet.has(i);
                  const isActiveMatch = activeMatchLine === i;

                  return (
                    <div
                      key={i}
                      ref={(node) => {
                        if (node) lineRefs.current.set(i, node);
                        else lineRefs.current.delete(i);
                      }}
                      className={`val-fulldoc-line ${isHeading ? 'is-heading' : ''} ${
                        isMatch ? 'is-match' : ''
                      } ${isActiveMatch ? 'is-active-match' : ''}`}
                    >
                      {line}
                    </div>
                  );
                })}
            </div>
          </div>
        )}
      </div>
    </div>,
    document.body
  );
};
