import React, { useEffect, useState } from 'react';
import { BookMarked } from 'lucide-react';
import { LatexMathView } from '../latexMathView';
import { isLocalMediaUri, resolveLocalMediaUri } from '../mediaService';

const SmartImage: React.FC<{ src: string; alt: string }> = ({ src, alt }) => {
  const [resolvedUrl, setResolvedUrl] = useState<string | null>(() =>
    isLocalMediaUri(src) ? null : src
  );
  const [zoomed, setZoomed] = useState(false);

  useEffect(() => {
    let active = true;
    if (isLocalMediaUri(src)) {
      resolveLocalMediaUri(src).then((url) => {
        if (active) setResolvedUrl(url);
      });
    } else {
      setResolvedUrl(src);
    }
    return () => {
      active = false;
    };
  }, [src]);

  if (!resolvedUrl) {
    return (
      <span className="pill pill-amber" style={{ display: 'inline-block', margin: '0.35rem 0' }}>
        Đang tải hình ảnh ({alt || 'sơ đồ'})...
      </span>
    );
  }

  return (
    <>
      <figure className="kb-md-figure">
        <img
          src={resolvedUrl}
          alt={alt}
          className="kb-md-img"
          onClick={() => setZoomed(true)}
          title="Nhấn để phóng to hình ảnh"
        />
        {alt && <figcaption className="kb-md-figcaption">{alt}</figcaption>}
      </figure>
      {zoomed && (
        <div
          className="modal-backdrop"
          style={{ zIndex: 'var(--z-command-palette, 1400)' }}
          onClick={() => setZoomed(false)}
        >
          <img
            src={resolvedUrl}
            alt={alt}
            style={{
              maxWidth: '94vw',
              maxHeight: '90dvh',
              borderRadius: '12px',
              boxShadow: 'var(--shadow-md)',
              background: '#fff',
            }}
          />
        </div>
      )}
    </>
  );
};

/**
 * Decides whether `$content$` is an intentional LaTeX math expression vs two standalone currency amounts.
 */
function looksLikeInlineLatex(candidate: string): boolean {
  if (!candidate || candidate.startsWith(' ') || candidate.endsWith(' ')) return false;
  // E.g. "25/m² và giá bán " -> contains Vietnamese prose words without LaTeX commands
  if (/^\d[\d,.]*\s/.test(candidate) && !/[=\\^_+\-*]/.test(candidate)) {
    return false;
  }
  return true;
}

export function renderInlineMarkdown(
  text: string,
  onOpenRef?: (refCode: string) => void
): React.ReactNode[] {
  const out: React.ReactNode[] = [];
  let i = 0;
  let key = 0;
  let plainBuf = '';

  const flushPlain = () => {
    if (plainBuf) {
      out.push(<React.Fragment key={key++}>{plainBuf}</React.Fragment>);
      plainBuf = '';
    }
  };

  while (i < text.length) {
    // 1. Escaped character (e.g. \$100)
    if (text[i] === '\\' && i + 1 < text.length && '$*`[]_\\'.includes(text[i + 1])) {
      plainBuf += text[i + 1];
      i += 2;
      continue;
    }

    // 2. Inline code `...`
    if (text[i] === '`') {
      const close = text.indexOf('`', i + 1);
      if (close > i) {
        flushPlain();
        out.push(<code key={key++}>{text.slice(i + 1, close)}</code>);
        i = close + 1;
        continue;
      }
    }

    // 3. Display math inline $$...$$ or \[...\]
    if (text.startsWith('$$', i)) {
      const close = text.indexOf('$$', i + 2);
      if (close > i + 1) {
        flushPlain();
        out.push(<LatexMathView key={key++} latex={text.slice(i + 2, close)} displayMode />);
        i = close + 2;
        continue;
      }
    }
    if (text.startsWith('\\(', i)) {
      const close = text.indexOf('\\)', i + 2);
      if (close > i + 1) {
        flushPlain();
        out.push(<LatexMathView key={key++} latex={text.slice(i + 2, close)} />);
        i = close + 2;
        continue;
      }
    }

    // 4. Inline math $...$
    if (text[i] === '$') {
      const close = text.indexOf('$', i + 1);
      if (close > i + 1) {
        const inner = text.slice(i + 1, close);
        if (looksLikeInlineLatex(inner)) {
          flushPlain();
          out.push(<LatexMathView key={key++} latex={inner} />);
          i = close + 1;
          continue;
        }
      }
    }

    // 5. Inline Quick Ref citation [[tt32-chi-phi]]
    if (text.startsWith('[[', i)) {
      const close = text.indexOf(']]', i + 2);
      if (close > i + 2) {
        const refCode = text.slice(i + 2, close).trim();
        flushPlain();
        out.push(
          <button
            key={key++}
            type="button"
            className="kb-ref-chip"
            onClick={() => onOpenRef?.(refCode)}
            title={`Tra cứu nhanh: ${refCode}`}
          >
            <BookMarked size={12} />
            <span>{refCode}</span>
          </button>
        );
        i = close + 2;
        continue;
      }
    }

    // 6. Image ![alt](src)
    if (text.startsWith('![', i)) {
      const altClose = text.indexOf('](', i + 2);
      if (altClose > i) {
        const urlClose = text.indexOf(')', altClose + 2);
        if (urlClose > altClose) {
          const alt = text.slice(i + 2, altClose);
          const src = text.slice(altClose + 2, urlClose).trim();
          flushPlain();
          out.push(<SmartImage key={key++} alt={alt} src={src} />);
          i = urlClose + 1;
          continue;
        }
      }
    }

    // 7. Link [label](url)
    if (text[i] === '[') {
      const labelClose = text.indexOf('](', i + 1);
      if (labelClose > i) {
        const urlClose = text.indexOf(')', labelClose + 2);
        if (urlClose > labelClose) {
          const label = text.slice(i + 1, labelClose);
          const href = text.slice(labelClose + 2, urlClose).trim();
          flushPlain();
          const isAnchorLink = href.startsWith('#');
          out.push(
            isAnchorLink ? (
              <a
                key={key++}
                href={href}
                className="kb-md-link"
                onClick={(e) => {
                  e.preventDefault();
                  const el = document.getElementById(href.slice(1));
                  if (el) {
                    el.scrollIntoView({ behavior: 'smooth', block: 'start' });
                  }
                }}
              >
                {renderInlineMarkdown(label, onOpenRef)}
              </a>
            ) : (
              <a key={key++} href={href} target="_blank" rel="noreferrer" className="kb-md-link">
                {renderInlineMarkdown(label, onOpenRef)}
              </a>
            )
          );
          i = urlClose + 1;
          continue;
        }
      }
    }

    // 8. Bold **...**
    if (text.startsWith('**', i)) {
      const close = text.indexOf('**', i + 2);
      if (close > i + 2) {
        flushPlain();
        out.push(<strong key={key++}>{renderInlineMarkdown(text.slice(i + 2, close), onOpenRef)}</strong>);
        i = close + 2;
        continue;
      }
    }

    // 9. Italic *...*
    if (text[i] === '*' && text[i + 1] !== ' ') {
      const close = text.indexOf('*', i + 1);
      if (close > i + 1) {
        flushPlain();
        out.push(<em key={key++}>{renderInlineMarkdown(text.slice(i + 1, close), onOpenRef)}</em>);
        i = close + 1;
        continue;
      }
    }

    // 10. Explicit <br> or <br/> inside table cells / prose
    if (/^<br\s*\/?>/i.test(text.slice(i, i + 6))) {
      const match = text.slice(i).match(/^<br\s*\/?>/i);
      if (match) {
        flushPlain();
        out.push(<br key={key++} />);
        i += match[0].length;
        continue;
      }
    }

    plainBuf += text[i];
    i += 1;
  }

  flushPlain();
  return out;
}

function splitTableRow(line: string): string[] {
  const trimmed = line.trim().replace(/^\|/, '').replace(/\|$/, '');
  const cells: string[] = [];
  let cur = '';
  let inMath = false;
  for (let i = 0; i < trimmed.length; i += 1) {
    const ch = trimmed[i];
    if (ch === '$' && trimmed[i - 1] !== '\\') inMath = !inMath;
    if (ch === '|' && !inMath && trimmed[i - 1] !== '\\') {
      cells.push(cur.trim());
      cur = '';
    } else {
      cur += ch;
    }
  }
  cells.push(cur.trim());
  return cells;
}

function isTableDividerRow(line: string): boolean {
  const trimmed = line.trim();
  if (!trimmed.includes('|') && !trimmed.includes('-')) return false;
  const cells = splitTableRow(trimmed);
  return cells.length > 0 && cells.every((c) => /^:?-{2,}:?$/.test(c));
}

export const InlineMarkdownLatex: React.FC<{
  text: string;
  onOpenRef?: (refCode: string) => void;
}> = ({ text, onOpenRef }) => {
  return <>{renderInlineMarkdown(text || '', onOpenRef)}</>;
};

export const MarkdownLatexView: React.FC<{
  content: string;
  onOpenRef?: (refCode: string) => void;
  className?: string;
}> = ({ content, onOpenRef, className = '' }) => {
  if (!content?.trim()) return null;

  const lines = content.replace(/\r\n/g, '\n').split('\n');
  const blocks: React.ReactNode[] = [];
  let i = 0;
  let bKey = 0;

  while (i < lines.length) {
    const line = lines[i];
    const trimmed = line.trim();

    if (!trimmed) {
      i += 1;
      continue;
    }

    // 1. Fenced code block ```...```
    if (trimmed.startsWith('```')) {
      const codeLines: string[] = [];
      i += 1;
      while (i < lines.length && !lines[i].trim().startsWith('```')) {
        codeLines.push(lines[i]);
        i += 1;
      }
      i += 1;
      blocks.push(
        <pre key={bKey++} className="kb-md-pre">
          <code>{codeLines.join('\n')}</code>
        </pre>
      );
      continue;
    }

    // 2. Display Math block $$ ... $$ or \[ ... \]
    if (trimmed.startsWith('$$') || trimmed.startsWith('\\[')) {
      const closeToken = trimmed.startsWith('$$') ? '$$' : '\\]';
      const firstRest = trimmed.slice(2);
      if (firstRest.endsWith(closeToken) && firstRest.length > 2) {
        blocks.push(
          <LatexMathView
            key={bKey++}
            latex={firstRest.slice(0, -closeToken.length)}
            displayMode
          />
        );
        i += 1;
        continue;
      }
      const mathLines: string[] = firstRest ? [firstRest] : [];
      i += 1;
      while (i < lines.length) {
        const cur = lines[i].trim();
        if (cur.endsWith(closeToken)) {
          const before = cur.slice(0, -closeToken.length);
          if (before) mathLines.push(before);
          i += 1;
          break;
        }
        mathLines.push(lines[i]);
        i += 1;
      }
      blocks.push(<LatexMathView key={bKey++} latex={mathLines.join('\n')} displayMode />);
      continue;
    }

    // 3. Horizontal rule
    if (/^(-{3,}|\*{3,})$/.test(trimmed)) {
      blocks.push(<hr key={bKey++} className="kb-md-hr" />);
      i += 1;
      continue;
    }

    // 4. Headings # .. ####
    const headingMatch = trimmed.match(/^(#{1,4})\s+(.+)$/);
    if (headingMatch) {
      const level = headingMatch[1].length;
      const children = renderInlineMarkdown(headingMatch[2], onOpenRef);
      if (level === 1) blocks.push(<h2 key={bKey++} className="kb-md-h1">{children}</h2>);
      else if (level === 2) blocks.push(<h3 key={bKey++} className="kb-md-h2">{children}</h3>);
      else if (level === 3) blocks.push(<h4 key={bKey++} className="kb-md-h3">{children}</h4>);
      else blocks.push(<h5 key={bKey++} className="kb-md-h4">{children}</h5>);
      i += 1;
      continue;
    }

    // 5. GFM Financial / Comparison Table
    if (trimmed.includes('|') && i + 1 < lines.length && isTableDividerRow(lines[i + 1])) {
      const headers = splitTableRow(lines[i]);
      const aligns = splitTableRow(lines[i + 1]).map((c) => {
        if (c.startsWith(':') && c.endsWith(':')) return 'center' as const;
        if (c.endsWith(':')) return 'right' as const;
        return 'left' as const;
      });
      i += 2;
      const bodyRows: string[][] = [];
      while (i < lines.length && lines[i].trim().includes('|') && lines[i].trim() !== '') {
        bodyRows.push(splitTableRow(lines[i]));
        i += 1;
      }
      blocks.push(
        <div key={bKey++} className="kb-table-scroll">
          <table className="kb-md-table">
            <thead>
              <tr>
                {headers.map((h, hIdx) => (
                  <th key={hIdx} style={{ textAlign: aligns[hIdx] ?? 'left' }}>
                    {renderInlineMarkdown(h, onOpenRef)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {bodyRows.map((r, rIdx) => (
                <tr key={rIdx}>
                  {headers.map((_, cIdx) => (
                    <td key={cIdx} style={{ textAlign: aligns[cIdx] ?? 'left' }}>
                      {renderInlineMarkdown(r[cIdx] ?? '', onOpenRef)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
      continue;
    }

    // 6. Blockquote / Callout (> [!NOTE], > [!IMPORTANT], > [!WARNING], > [!TIP])
    if (trimmed.startsWith('>')) {
      const quoteLines: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith('>')) {
        quoteLines.push(lines[i].trim().replace(/^>\s?/, ''));
        i += 1;
      }
      const firstLine = quoteLines[0] ?? '';
      const alertMatch = firstLine.match(/^\[!(NOTE|TIP|IMPORTANT|WARNING|CAUTION)\]\s*(.*)$/i);
      const tone = alertMatch ? alertMatch[1].toLowerCase() : 'default';
      const cleanedLines = alertMatch
        ? [alertMatch[2], ...quoteLines.slice(1)].filter(Boolean)
        : quoteLines;

      blocks.push(
        <blockquote key={bKey++} className={`kb-md-callout kb-callout-${tone}`}>
          {cleanedLines.map((ql, qIdx) => (
            <p key={qIdx}>{renderInlineMarkdown(ql, onOpenRef)}</p>
          ))}
        </blockquote>
      );
      continue;
    }

    // 7. Unordered or Ordered List
    const isUl = /^[-*•]\s+/.test(trimmed);
    const isOl = /^\d+[.)]\s+/.test(trimmed);
    if (isUl || isOl) {
      const items: string[] = [];
      while (
        i < lines.length &&
        (isUl ? /^[-*•]\s+/.test(lines[i].trim()) : /^\d+[.)]\s+/.test(lines[i].trim()))
      ) {
        items.push(
          lines[i]
            .trim()
            .replace(isUl ? /^[-*•]\s+/ : /^\d+[.)]\s+/, '')
        );
        i += 1;
      }
      const ListTag = isOl ? 'ol' : 'ul';
      blocks.push(
        <ListTag key={bKey++} className="kb-md-list">
          {items.map((it, idx) => (
            <li key={idx}>{renderInlineMarkdown(it, onOpenRef)}</li>
          ))}
        </ListTag>
      );
      continue;
    }

    // 8. Standard Paragraph (joins consecutive plain lines)
    const paraLines: string[] = [trimmed];
    i += 1;
    while (
      i < lines.length &&
      lines[i].trim() !== '' &&
      !lines[i].trim().startsWith('#') &&
      !lines[i].trim().startsWith('>') &&
      !lines[i].trim().startsWith('```') &&
      !lines[i].trim().startsWith('$$') &&
      !/^[-*•]\s+/.test(lines[i].trim()) &&
      !/^\d+[.)]\s+/.test(lines[i].trim()) &&
      !(lines[i].includes('|') && i + 1 < lines.length && isTableDividerRow(lines[i + 1]))
    ) {
      paraLines.push(lines[i].trim());
      i += 1;
    }

    blocks.push(
      <p key={bKey++} className="kb-md-p">
        {paraLines.map((pl, pIdx) => (
          <React.Fragment key={pIdx}>
            {pIdx > 0 && <br />}
            {renderInlineMarkdown(pl, onOpenRef)}
          </React.Fragment>
        ))}
      </p>
    );
  }

  return <div className={`kb-markdown-body ${className}`.trim()}>{blocks}</div>;
};
