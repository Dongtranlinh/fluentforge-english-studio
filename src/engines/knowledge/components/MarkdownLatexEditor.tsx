import React, { useMemo, useRef, useState } from 'react';
import { BookMarked, Eye, ImagePlus, Plus, Table, X } from 'lucide-react';
import { usePlatform } from '../../../core/PlatformContext';
import { storeEditorImage } from '../mediaService';
import { normalizeViSearch } from '../searchIndex';
import { KbReference } from '../types';
import { MarkdownLatexView } from './MarkdownLatexView';

interface MarkdownLatexEditorProps {
  label: string;
  value: string;
  onChange: (next: string) => void;
  domainId: string;
  rows?: number;
  placeholder?: string;
}

export const MarkdownLatexEditor: React.FC<MarkdownLatexEditorProps> = ({
  label,
  value,
  onChange,
  domainId,
  rows = 8,
  placeholder = 'Hỗ trợ Markdown, bảng | A | B |, công thức $PV = ...$ hoặc $$...$$ và Ctrl+V dán ảnh trực tiếp...',
}) => {
  const { supabase, user } = usePlatform();
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const [mode, setMode] = useState<'split' | 'write' | 'preview'>('split');
  const [uploadingImg, setUploadingImg] = useState(false);
  const [uploadNote, setUploadNote] = useState('');

  const insertAtCursor = (snippet: string) => {
    const el = textareaRef.current;
    if (!el) {
      onChange(`${value}${value.endsWith('\n') || !value ? '' : '\n'}${snippet}`);
      return;
    }
    const start = el.selectionStart ?? value.length;
    const end = el.selectionEnd ?? value.length;
    const next = `${value.slice(0, start)}${snippet}${value.slice(end)}`;
    onChange(next);
    window.setTimeout(() => {
      el.focus();
      const pos = start + snippet.length;
      el.setSelectionRange(pos, pos);
    }, 0);
  };

  const handleImageFiles = async (files: FileList | File[]) => {
    const imageFile = Array.from(files).find((f) => f.type.startsWith('image/'));
    if (!imageFile) return;

    setUploadingImg(true);
    setUploadNote('Đang nén ảnh WebP & chèn vào nội dung...');
    try {
      const { markdownUri, isCloud } = await storeEditorImage({
        file: imageFile,
        domainId,
        supabase,
        userId: user?.id ?? null,
      });
      insertAtCursor(`\n![Sơ đồ minh họa](${markdownUri})\n`);
      setUploadNote(
        isCloud
          ? 'Đã nén & tải ảnh lên Supabase Storage!'
          : 'Đã nén & lưu ảnh Offline (tự đẩy lên Cloud khi đồng bộ)!'
      );
    } catch (err) {
      setUploadNote(err instanceof Error ? err.message : 'Lỗi xử lý ảnh.');
    } finally {
      setUploadingImg(false);
    }
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLTextAreaElement>) => {
    const items = e.clipboardData?.items;
    if (!items) return;
    const imgFiles: File[] = [];
    for (let i = 0; i < items.length; i += 1) {
      if (items[i].type.startsWith('image/')) {
        const f = items[i].getAsFile();
        if (f) imgFiles.push(f);
      }
    }
    if (imgFiles.length > 0) {
      e.preventDefault();
      void handleImageFiles(imgFiles);
    }
  };

  return (
    <div className="kb-editor-wrap stack-sm">
      <div className="toolbar-row" style={{ flexWrap: 'wrap', gap: '0.4rem' }}>
        <strong className="small-text">{label}</strong>
        <div className="toolbar-group" style={{ flexWrap: 'wrap', gap: '0.3rem' }}>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => insertAtCursor('**In đậm**')}
          >
            <strong>B</strong>
          </button>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() =>
              insertAtCursor(
                '\n| Chỉ tiêu | TSSS 1 | TSSS 2 | Tài sản TĐG |\n| :--- | ---: | ---: | ---: |\n| Giá giao dịch | 100 | 105 | ? |\n'
              )
            }
            title="Chèn bảng số liệu Markdown"
          >
            <Table size={13} /> Bảng
          </button>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => insertAtCursor('$PV = \\frac{CF}{(1+r)^n}$')}
            title="Chèn công thức inline"
          >
            $f(x)$
          </button>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() =>
              insertAtCursor('\n$$\nV_0 = \\sum_{t=1}^{n} \\frac{CF_t}{(1+r)^t}\n$$\n')
            }
            title="Chèn công thức dòng riêng"
          >
            $$∑$$
          </button>
          <label className="btn btn-secondary btn-sm" style={{ cursor: 'pointer' }}>
            <ImagePlus size={13} /> {uploadingImg ? 'Đang xử lý...' : 'Dán / Tải ảnh'}
            <input
              type="file"
              accept="image/*"
              style={{ display: 'none' }}
              onChange={(e) => {
                if (e.target.files) void handleImageFiles(e.target.files);
              }}
            />
          </label>
          <div className="segmented" style={{ padding: '2px' }}>
            <button
              type="button"
              className={mode === 'write' ? 'active' : ''}
              onClick={() => setMode('write')}
            >
              Soạn
            </button>
            <button
              type="button"
              className={mode === 'split' ? 'active' : ''}
              onClick={() => setMode('split')}
            >
              Song song
            </button>
            <button
              type="button"
              className={mode === 'preview' ? 'active' : ''}
              onClick={() => setMode('preview')}
            >
              <Eye size={12} /> Xem thử
            </button>
          </div>
        </div>
      </div>

      {uploadNote && <span className="small-text muted-text">{uploadNote}</span>}

      <div className={`kb-editor-grid kb-editor-${mode}`}>
        {mode !== 'preview' && (
          <textarea
            ref={textareaRef}
            rows={rows}
            value={value}
            onChange={(e) => onChange(e.target.value)}
            onPaste={handlePaste}
            placeholder={placeholder}
            className="kb-editor-textarea"
          />
        )}
        {mode !== 'write' && (
          <div className="kb-editor-preview">
            {value.trim() ? (
              <MarkdownLatexView content={value} />
            ) : (
              <span className="small-text muted-text">
                Khung xem trước trực tiếp (Markdown, bảng biểu &amp; công thức LaTeX)...
              </span>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export const RefIdsPicker: React.FC<{
  selectedCodes: string[];
  onChange: (codes: string[]) => void;
  availableReferences: KbReference[];
}> = ({ selectedCodes, onChange, availableReferences }) => {
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = normalizeViSearch(query);
    if (!q) return availableReferences.slice(0, 10);
    return availableReferences
      .filter((r) =>
        normalizeViSearch(`${r.code} ${r.symbolNotation} ${r.docNumber} ${r.title}`).includes(q)
      )
      .slice(0, 12);
  }, [availableReferences, query]);

  const addCode = (raw: string) => {
    const clean = raw
      .trim()
      .toLowerCase()
      .replace(/\s+/g, '-');
    if (!clean || selectedCodes.includes(clean)) return;
    onChange([...selectedCodes, clean]);
    setQuery('');
  };

  const removeCode = (code: string) => {
    onChange(selectedCodes.filter((c) => c !== code));
  };

  return (
    <div className="stack-sm">
      <strong className="small-text">
        <BookMarked size={14} style={{ verticalAlign: 'middle' }} /> Thẻ liên kết tra cứu nhanh (
        <code>ref_ids</code>)
      </strong>

      {selectedCodes.length > 0 && (
        <div className="toolbar-group" style={{ flexWrap: 'wrap', gap: '0.35rem' }}>
          {selectedCodes.map((code) => (
            <span key={code} className="kb-ref-chip">
              <span>{code}</span>
              <button
                type="button"
                onClick={() => removeCode(code)}
                style={{
                  border: 'none',
                  background: 'transparent',
                  padding: 0,
                  cursor: 'pointer',
                  display: 'inline-flex',
                }}
                aria-label={`Bỏ ${code}`}
              >
                <X size={12} />
              </button>
            </span>
          ))}
        </div>
      )}

      <div className="toolbar-group" style={{ gap: '0.4rem' }}>
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && query.trim()) {
              e.preventDefault();
              addCode(query);
            }
          }}
          placeholder="Tìm mã Luật / Chuẩn mực / Công thức (VD: tt32-chi-phi, ct-pv)..."
        />
        {query.trim() && (
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => addCode(query)}
          >
            <Plus size={13} /> Gắn mã "{query.trim()}"
          </button>
        )}
      </div>

      {filtered.length > 0 && (
        <div
          className="toolbar-group"
          style={{ flexWrap: 'wrap', gap: '0.3rem', maxHeight: '86px', overflowY: 'auto' }}
        >
          {filtered.map((ref) => {
            const active = selectedCodes.includes(ref.code);
            return (
              <button
                key={ref.id}
                type="button"
                className={`pill ${active ? 'pill-teal' : ''}`}
                style={{ cursor: 'pointer', border: '1px solid var(--border)' }}
                onClick={() => (active ? removeCode(ref.code) : addCode(ref.code))}
                title={ref.title}
              >
                + {ref.code} {ref.symbolNotation ? `(${ref.symbolNotation})` : ''}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};
