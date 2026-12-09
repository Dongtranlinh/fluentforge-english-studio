const ABBREVIATIONS = new Set([
  'mr',
  'mrs',
  'ms',
  'dr',
  'prof',
  'sr',
  'jr',
  'st',
  'vs',
  'etc',
  'e.g',
  'i.e',
  'u.s',
  'u.k',
  'fig',
  'no',
  'vol',
]);

export function cleanSelectedSnippet(raw: string): string {
  return raw
    .trim()
    .replace(/^[.,!?;:"'()\[\]{}“”‘’…—–]+|[.,!?;:"'()\[\]{}“”‘’…—–]+$/g, '')
    .replace(/\s+/g, ' ');
}

interface SentenceSpan {
  start: number;
  end: number;
  text: string;
}

/**
 * Splits a paragraph into sentence spans while avoiding splits inside decimals
 * and common English abbreviations.
 */
export function splitParagraphIntoSentences(paragraph: string): SentenceSpan[] {
  const spans: SentenceSpan[] = [];
  if (!paragraph.trim()) return spans;

  let start = 0;
  const len = paragraph.length;

  for (let i = 0; i < len; i += 1) {
    const ch = paragraph[i];
    if (ch !== '.' && ch !== '!' && ch !== '?' && ch !== '…') continue;

    // Skip decimal numbers like 3.5
    if (ch === '.' && i > 0 && i + 1 < len && /\d/.test(paragraph[i - 1]) && /\d/.test(paragraph[i + 1])) {
      continue;
    }

    // Check abbreviation before '.'
    if (ch === '.') {
      let wordStart = i - 1;
      while (wordStart >= 0 && /[a-zA-Z.]/.test(paragraph[wordStart])) {
        wordStart -= 1;
      }
      const token = paragraph.slice(wordStart + 1, i).toLowerCase();
      if (ABBREVIATIONS.has(token)) {
        continue;
      }
    }

    // Consume trailing punctuation or closing quotes/brackets
    let end = i + 1;
    while (end < len && /[.!?…"”’')\]\s]/.test(paragraph[end])) {
      if (/\s/.test(paragraph[end])) break;
      end += 1;
    }

    // Only split if followed by end of paragraph or whitespace
    if (end >= len || /\s/.test(paragraph[end])) {
      const text = paragraph.slice(start, end).trim();
      if (text) {
        spans.push({ start, end, text });
      }
      while (end < len && /\s/.test(paragraph[end])) {
        end += 1;
      }
      start = end;
      i = end - 1;
    }
  }

  if (start < len) {
    const tail = paragraph.slice(start).trim();
    if (tail) {
      spans.push({ start, end: len, text: tail });
    }
  }

  return spans;
}

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Extracts the sentence and paragraph containing `targetText` inside `contentText`.
 * Uses exact `paragraphIndex` and `charOffset` when available from DOM selection/click.
 */
export function extractSentenceAndParagraph(
  contentText: string,
  targetText: string,
  options?: { paragraphIndex?: number; charOffset?: number }
): { sentence: string; paragraph: string } {
  const paragraphs = contentText
    .split(/\n+/)
    .map((p) => p.trim())
    .filter(Boolean);

  if (paragraphs.length === 0) {
    return { sentence: '', paragraph: '' };
  }

  let chosenParagraph = '';
  if (
    typeof options?.paragraphIndex === 'number' &&
    options.paragraphIndex >= 0 &&
    options.paragraphIndex < paragraphs.length
  ) {
    chosenParagraph = paragraphs[options.paragraphIndex];
  } else {
    const cleanedTarget = cleanSelectedSnippet(targetText);
    if (cleanedTarget) {
      const wordRegex = new RegExp(`\\b${escapeRegex(cleanedTarget)}\\b`, 'i');
      chosenParagraph =
        paragraphs.find((p) => wordRegex.test(p)) ??
        paragraphs.find((p) => p.toLowerCase().includes(cleanedTarget.toLowerCase())) ??
        '';
    }
    if (!chosenParagraph) {
      chosenParagraph = paragraphs[0];
    }
  }

  const spans = splitParagraphIntoSentences(chosenParagraph);
  if (spans.length === 0) {
    return { sentence: chosenParagraph, paragraph: chosenParagraph };
  }

  if (typeof options?.charOffset === 'number' && options.charOffset >= 0) {
    const offset = options.charOffset;
    const byOffset =
      spans.find((sp) => offset >= sp.start && offset <= sp.end) ??
      spans.find((sp) => offset < sp.start);
    if (byOffset) {
      return { sentence: byOffset.text, paragraph: chosenParagraph };
    }
  }

  const cleanedTarget = cleanSelectedSnippet(targetText);
  if (cleanedTarget) {
    const wordRegex = new RegExp(`\\b${escapeRegex(cleanedTarget)}\\b`, 'i');
    const matchedSpan =
      spans.find((sp) => wordRegex.test(sp.text)) ??
      spans.find((sp) => sp.text.toLowerCase().includes(cleanedTarget.toLowerCase()));
    if (matchedSpan) {
      return { sentence: matchedSpan.text, paragraph: chosenParagraph };
    }
  }

  return { sentence: spans[0].text, paragraph: chosenParagraph };
}
