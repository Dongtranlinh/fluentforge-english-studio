import React from 'react';

const LATEX_SYMBOLS: Record<string, string> = {
  alpha: 'α',
  beta: 'β',
  gamma: 'γ',
  delta: 'δ',
  epsilon: 'ε',
  theta: 'θ',
  lambda: 'λ',
  mu: 'μ',
  pi: 'π',
  rho: 'ρ',
  sigma: 'σ',
  tau: 'τ',
  phi: 'φ',
  omega: 'ω',
  Gamma: 'Γ',
  Delta: 'Δ',
  Theta: 'Θ',
  Lambda: 'Λ',
  Pi: 'Π',
  Sigma: 'Σ',
  Omega: 'Ω',
  times: '×',
  cdot: '·',
  div: '÷',
  pm: '±',
  mp: '∓',
  le: '≤',
  leq: '≤',
  ge: '≥',
  geq: '≥',
  ne: '≠',
  neq: '≠',
  approx: '≈',
  equiv: '≡',
  sim: '∼',
  propto: '∝',
  infty: '∞',
  partial: '∂',
  nabla: '∇',
  to: '→',
  rightarrow: '→',
  leftarrow: '←',
  Rightarrow: '⇒',
  Leftarrow: '⇐',
  Leftrightarrow: '⇔',
  iff: '⇔',
  forall: '∀',
  exists: '∃',
  in: '∈',
  notin: '∉',
  subset: '⊂',
  subseteq: '⊆',
  cup: '∪',
  cap: '∩',
  dots: '…',
  ldots: '…',
  cdots: '⋯',
  quad: '\u2003',
  qquad: '\u2003\u2003',
  ',': '\u2009',
  ';': '\u2004',
  ':': '\u2005',
  ' ': ' ',
  '%': '%',
  '$': '$',
  '&': '&',
  '_': '_',
  '{': '{',
  '}': '}',
};

function unescapeLatexText(raw: string): string {
  return raw
    .replace(/\\([%&$_\{\}])/g, '$1')
    .replace(/\\,/g, '\u2009')
    .replace(/\\;/g, '\u2004')
    .replace(/\\:/g, '\u2005')
    .replace(/\\ /g, ' ');
}

type MathNode =
  | { kind: 'text'; value: string; roman?: boolean; bold?: boolean }
  | { kind: 'sym'; value: string }
  | { kind: 'group'; children: MathNode[]; bold?: boolean }
  | { kind: 'frac'; num: MathNode; den: MathNode }
  | { kind: 'sqrt'; degree?: MathNode; body: MathNode }
  | { kind: 'bigop'; op: string; sub?: MathNode; sup?: MathNode }
  | { kind: 'scripts'; base: MathNode; sub?: MathNode; sup?: MathNode }
  | { kind: 'cases'; rows: Array<{ expr: MathNode[]; cond?: MathNode[] }> };

function readBalancedGroup(src: string, start: number, openCh = '{', closeCh = '}'): { content: string; nextIdx: number } {
  if (src[start] !== openCh) {
    return { content: src[start] ?? '', nextIdx: Math.min(src.length, start + 1) };
  }
  let depth = 0;
  let i = start;
  while (i < src.length) {
    const ch = src[i];
    if (ch === '\\') {
      i += 2;
      continue;
    }
    if (ch === openCh) depth += 1;
    else if (ch === closeCh) {
      depth -= 1;
      if (depth === 0) {
        return { content: src.slice(start + 1, i), nextIdx: i + 1 };
      }
    }
    i += 1;
  }
  return { content: src.slice(start + 1), nextIdx: src.length };
}

function skipSpaces(src: string, idx: number): number {
  let i = idx;
  while (i < src.length && /\s/.test(src[i])) i += 1;
  return i;
}

function parseSingleAtom(src: string, startIdx: number): { node: MathNode | null; nextIdx: number } {
  const i = skipSpaces(src, startIdx);
  if (i >= src.length) return { node: null, nextIdx: i };

  const ch = src[i];

  if (ch === '{') {
    const { content, nextIdx } = readBalancedGroup(src, i, '{', '}');
    return { node: { kind: 'group', children: parseLatexNodes(content) }, nextIdx };
  }

  if (ch === '\\') {
    const nextCh = src[i + 1];
    if (!nextCh) return { node: null, nextIdx: i + 1 };

    // Escaped single symbol like \%, \$, \{, \}, \,
    if (!/[a-zA-Z]/.test(nextCh)) {
      const mapped = LATEX_SYMBOLS[nextCh] ?? nextCh;
      return { node: { kind: 'sym', value: mapped }, nextIdx: i + 2 };
    }

    let cmdEnd = i + 1;
    while (cmdEnd < src.length && /[a-zA-Z]/.test(src[cmdEnd])) cmdEnd += 1;
    const cmd = src.slice(i + 1, cmdEnd);

    if (cmd === 'left' || cmd === 'right') {
      const delimIdx = skipSpaces(src, cmdEnd);
      if (delimIdx >= src.length) return { node: null, nextIdx: delimIdx };
      if (src[delimIdx] === '\\' && (src[delimIdx + 1] === '{' || src[delimIdx + 1] === '}')) {
        return { node: { kind: 'sym', value: src[delimIdx + 1] }, nextIdx: delimIdx + 2 };
      }
      if (src[delimIdx] === '.') {
        return { node: { kind: 'sym', value: '' }, nextIdx: delimIdx + 1 };
      }
      return { node: { kind: 'sym', value: src[delimIdx] }, nextIdx: delimIdx + 1 };
    }

    if (cmd === 'frac' || cmd === 'dfrac' || cmd === 'tfrac') {
      const p1 = skipSpaces(src, cmdEnd);
      const numGrp = readBalancedGroup(src, p1, '{', '}');
      const p2 = skipSpaces(src, numGrp.nextIdx);
      const denGrp = readBalancedGroup(src, p2, '{', '}');
      return {
        node: {
          kind: 'frac',
          num: { kind: 'group', children: parseLatexNodes(numGrp.content) },
          den: { kind: 'group', children: parseLatexNodes(denGrp.content) },
        },
        nextIdx: denGrp.nextIdx,
      };
    }

    if (cmd === 'sqrt') {
      let cur = skipSpaces(src, cmdEnd);
      let degree: MathNode | undefined;
      if (src[cur] === '[') {
        const degGrp = readBalancedGroup(src, cur, '[', ']');
        degree = { kind: 'group', children: parseLatexNodes(degGrp.content) };
        cur = skipSpaces(src, degGrp.nextIdx);
      }
      const bodyGrp = readBalancedGroup(src, cur, '{', '}');
      return {
        node: {
          kind: 'sqrt',
          degree,
          body: { kind: 'group', children: parseLatexNodes(bodyGrp.content) },
        },
        nextIdx: bodyGrp.nextIdx,
      };
    }

    if (cmd === 'text' || cmd === 'textrm' || cmd === 'mathrm' || cmd === 'operatorname') {
      const cur = skipSpaces(src, cmdEnd);
      const grp = readBalancedGroup(src, cur, '{', '}');
      return {
        node: { kind: 'text', value: unescapeLatexText(grp.content), roman: true },
        nextIdx: grp.nextIdx,
      };
    }

    if (cmd === 'textbf' || cmd === 'mathbf') {
      const cur = skipSpaces(src, cmdEnd);
      const grp = readBalancedGroup(src, cur, '{', '}');
      return {
        node: { kind: 'group', bold: true, children: parseLatexNodes(grp.content) },
        nextIdx: grp.nextIdx,
      };
    }

    if (cmd === 'begin') {
      const cur = skipSpaces(src, cmdEnd);
      const envGrp = readBalancedGroup(src, cur, '{', '}');
      const envName = envGrp.content.trim();
      const endTag = `\\end{${envName}}`;
      const endPos = src.indexOf(endTag, envGrp.nextIdx);
      const body =
        endPos >= 0
          ? src.slice(envGrp.nextIdx, endPos)
          : src.slice(envGrp.nextIdx);
      const nextIdx = endPos >= 0 ? endPos + endTag.length : src.length;

      if (envName === 'cases') {
        const rawRows = body
          .split(/\\\\/)
          .map((r) => r.trim())
          .filter(Boolean);
        const rows = rawRows.map((rowStr) => {
          const parts = rowStr.split('&');
          return {
            expr: parseLatexNodes(parts[0] ?? ''),
            cond: parts[1] ? parseLatexNodes(parts.slice(1).join(' ')) : undefined,
          };
        });
        return { node: { kind: 'cases', rows }, nextIdx };
      }

      return { node: { kind: 'group', children: parseLatexNodes(body) }, nextIdx };
    }

    if (cmd === 'sum' || cmd === 'prod' || cmd === 'lim' || cmd === 'int') {
      const opSymbol =
        cmd === 'sum' ? '∑' : cmd === 'prod' ? '∏' : cmd === 'int' ? '∫' : 'lim';
      return { node: { kind: 'bigop', op: opSymbol }, nextIdx: cmdEnd };
    }

    if (cmd in LATEX_SYMBOLS) {
      return { node: { kind: 'sym', value: LATEX_SYMBOLS[cmd] }, nextIdx: cmdEnd };
    }

    return { node: { kind: 'text', value: cmd, roman: true }, nextIdx: cmdEnd };
  }

  // Group consecutive digits/decimals or operators cleanly
  if (/[0-9.,]/.test(ch)) {
    let end = i + 1;
    while (end < src.length && /[0-9.,]/.test(src[end])) end += 1;
    return { node: { kind: 'text', value: src.slice(i, end), roman: true }, nextIdx: end };
  }

  if ('+-=<>()/[]|:*'.includes(ch)) {
    const opDisplay = ch === '-' ? '−' : ch;
    return { node: { kind: 'sym', value: opDisplay }, nextIdx: i + 1 };
  }

  return { node: { kind: 'text', value: ch }, nextIdx: i + 1 };
}

function parseLatexNodes(src: string): MathNode[] {
  const nodes: MathNode[] = [];
  let idx = 0;

  while (idx < src.length) {
    const { node, nextIdx } = parseSingleAtom(src, idx);
    if (!node) {
      idx = nextIdx;
      continue;
    }
    idx = nextIdx;

    // Check trailing subscript (_) and/or superscript (^)
    let sub: MathNode | undefined;
    let sup: MathNode | undefined;

    for (let pass = 0; pass < 2; pass += 1) {
      const peek = skipSpaces(src, idx);
      if (src[peek] === '_' && !sub) {
        const parsedSub = parseSingleAtom(src, peek + 1);
        sub = parsedSub.node ?? undefined;
        idx = parsedSub.nextIdx;
      } else if (src[peek] === '^' && !sup) {
        const parsedSup = parseSingleAtom(src, peek + 1);
        sup = parsedSup.node ?? undefined;
        idx = parsedSup.nextIdx;
      } else {
        break;
      }
    }

    if (sub || sup) {
      if (node.kind === 'bigop') {
        nodes.push({ ...node, sub, sup });
      } else {
        nodes.push({ kind: 'scripts', base: node, sub, sup });
      }
    } else {
      nodes.push(node);
    }
  }

  return nodes;
}

function renderNode(node: MathNode, key: number, displayMode: boolean): React.ReactNode {
  switch (node.kind) {
    case 'text':
      return (
        <span
          key={key}
          className={node.roman ? 'kb-math-rm' : 'kb-math-var'}
          style={node.bold ? { fontWeight: 700 } : undefined}
        >
          {node.value}
        </span>
      );
    case 'sym':
      return node.value ? (
        <span key={key} className="kb-math-op">
          {node.value}
        </span>
      ) : null;
    case 'group':
      return (
        <span
          key={key}
          className="kb-math-grp"
          style={node.bold ? { fontWeight: 700 } : undefined}
        >
          {node.children.map((c, idx) => renderNode(c, idx, displayMode))}
        </span>
      );
    case 'frac':
      return (
        <span key={key} className="kb-math-frac">
          <span className="kb-math-num">{renderNode(node.num, 0, false)}</span>
          <span className="kb-math-den">{renderNode(node.den, 1, false)}</span>
        </span>
      );
    case 'sqrt':
      return (
        <span key={key} className="kb-math-sqrt">
          {node.degree && (
            <sup className="kb-math-sqrt-deg">{renderNode(node.degree, 0, false)}</sup>
          )}
          <span className="kb-math-sqrt-sign">√</span>
          <span className="kb-math-sqrt-body">{renderNode(node.body, 1, false)}</span>
        </span>
      );
    case 'bigop':
      if (displayMode) {
        return (
          <span key={key} className="kb-math-bigop">
            {node.sup && <span className="kb-math-bigop-sup">{renderNode(node.sup, 0, false)}</span>}
            <span className="kb-math-bigop-sym">{node.op}</span>
            {node.sub && <span className="kb-math-bigop-sub">{renderNode(node.sub, 1, false)}</span>}
          </span>
        );
      }
      return (
        <span key={key} className="kb-math-scripts">
          <span className="kb-math-bigop-inline">{node.op}</span>
          <span className="kb-math-subsup-col">
            {node.sup && <sup className="kb-math-sup">{renderNode(node.sup, 0, false)}</sup>}
            {node.sub && <sub className="kb-math-sub">{renderNode(node.sub, 1, false)}</sub>}
          </span>
        </span>
      );
    case 'scripts':
      if (node.sub && node.sup) {
        return (
          <span key={key} className="kb-math-scripts">
            {renderNode(node.base, 0, displayMode)}
            <span className="kb-math-subsup-col">
              <sup className="kb-math-sup">{renderNode(node.sup, 1, false)}</sup>
              <sub className="kb-math-sub">{renderNode(node.sub, 2, false)}</sub>
            </span>
          </span>
        );
      }
      return (
        <span key={key} className="kb-math-scripts">
          {renderNode(node.base, 0, displayMode)}
          {node.sup && <sup className="kb-math-sup">{renderNode(node.sup, 1, false)}</sup>}
          {node.sub && <sub className="kb-math-sub">{renderNode(node.sub, 2, false)}</sub>}
        </span>
      );
    case 'cases':
      return (
        <span key={key} className="kb-math-cases">
          <span className="kb-math-cases-brace">{'{'}</span>
          <span className="kb-math-cases-rows">
            {node.rows.map((r, rIdx) => (
              <span key={rIdx} className="kb-math-cases-row">
                <span>{r.expr.map((c, cIdx) => renderNode(c, cIdx, false))}</span>
                {r.cond && (
                  <span className="kb-math-cases-cond">
                    {r.cond.map((c, cIdx) => renderNode(c, cIdx, false))}
                  </span>
                )}
              </span>
            ))}
          </span>
        </span>
      );
  }
}

export const LatexMathView: React.FC<{
  latex: string;
  displayMode?: boolean;
}> = ({ latex, displayMode = false }) => {
  const cleaned = latex.trim();
  const ast = React.useMemo(() => parseLatexNodes(cleaned), [cleaned]);

  if (displayMode) {
    return (
      <div className="kb-math-display" role="math" aria-label={cleaned}>
        {ast.map((n, idx) => renderNode(n, idx, true))}
      </div>
    );
  }

  return (
    <span className="kb-math-inline" role="math" aria-label={cleaned}>
      {ast.map((n, idx) => renderNode(n, idx, false))}
    </span>
  );
};
