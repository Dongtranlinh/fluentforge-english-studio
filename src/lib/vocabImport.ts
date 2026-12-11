import { PartOfSpeech } from '../types';

export interface ImportedVocabRow {
  word: string;
  definitionEn: string;
  meaning: string;
  example: string;
  partOfSpeech: PartOfSpeech;
  collocations: string[];
  synonyms: string[];
  phonetic?: string;
  exampleTranslation?: string;
}

export interface ParsedVocabImport {
  rows: ImportedVocabRow[];
  matchedColumns: string[];
  skippedRows: number;
  hasHeader: boolean;
}

type CanonicalField =
  | 'word'
  | 'definitionEn'
  | 'meaning'
  | 'example'
  | 'partOfSpeech'
  | 'collocations'
  | 'synonyms'
  | 'phonetic'
  | 'exampleTranslation';

const HEADER_ALIASES: Record<CanonicalField, string[]> = {
  word: ['word', 'term', 'vocab', 'vocabulary', 'từ', 'tu', 'từ vựng', 'tu vung', 'english'],
  definitionEn: [
    'definition (en)',
    'definition(en)',
    'definition',
    'en definition',
    'english definition',
    'meaning (en)',
    'en meaning',
    'def',
    'định nghĩa',
    'định nghĩa (en)',
  ],
  meaning: [
    'vietnamese (nghĩa tiếng việt)',
    'vietnamese',
    'nghĩa tiếng việt',
    'nghia tieng viet',
    'nghĩa',
    'nghia',
    'meaning',
    'meaning (vi)',
    'vi meaning',
    'vi',
    'tiếng việt',
    'tieng viet',
    'translation',
  ],
  example: [
    'example sentence',
    'example',
    'sentence',
    'ví dụ',
    'vi du',
    'câu ví dụ',
    'cau vi du',
  ],
  partOfSpeech: [
    'word type',
    'type',
    'part of speech',
    'pos',
    'loại từ',
    'loai tu',
    'word class',
  ],
  collocations: ['collocations', 'collocation', 'cụm từ', 'cum tu', 'cụm từ đi kèm'],
  synonyms: ['synonyms', 'synonym', 'từ đồng nghĩa', 'tu dong nghia', 'đồng nghĩa'],
  phonetic: ['phonetic', 'ipa', 'phiên âm', 'phien am'],
  exampleTranslation: ['example translation', 'dịch ví dụ', 'nghĩa ví dụ', 'nghĩa câu ví dụ'],
};

const FIELD_LABELS: Record<CanonicalField, string> = {
  word: 'Word',
  definitionEn: 'Definition (EN)',
  meaning: 'Vietnamese',
  example: 'Example Sentence',
  partOfSpeech: 'Word Type',
  collocations: 'Collocations',
  synonyms: 'Synonyms',
  phonetic: 'Phonetic',
  exampleTranslation: 'Example Translation',
};

function cleanHeader(raw: unknown): string {
  return String(raw ?? '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ');
}

function matchHeaderField(cell: unknown): CanonicalField | null {
  const cleaned = cleanHeader(cell);
  if (!cleaned) return null;
  for (const [field, aliases] of Object.entries(HEADER_ALIASES) as [CanonicalField, string[]][]) {
    if (aliases.includes(cleaned)) return field;
  }
  // Soft partial matches for common variations
  if (cleaned.includes('word type') || cleaned.includes('part of speech')) return 'partOfSpeech';
  if (cleaned.includes('definition')) return 'definitionEn';
  if (cleaned.includes('vietnamese') || cleaned.includes('nghĩa tiếng việt')) return 'meaning';
  if (cleaned.includes('example')) return 'example';
  if (cleaned.includes('collocation')) return 'collocations';
  if (cleaned.includes('synonym')) return 'synonyms';
  if (cleaned === 'word' || cleaned.startsWith('word ')) return 'word';
  return null;
}

export function normalizePartOfSpeech(raw: unknown): PartOfSpeech {
  const v = String(raw ?? '')
    .trim()
    .toLowerCase()
    .replace(/[().]/g, '');
  if (!v) return '';
  if (['n', 'noun', 'nouns', 'danh từ', 'danh tu'].includes(v)) return 'noun';
  if (['v', 'vb', 'verb', 'verbs', 'động từ', 'dong tu'].includes(v)) return 'verb';
  if (['adj', 'adjective', 'tính từ', 'tinh tu'].includes(v)) return 'adj';
  if (['adv', 'adverb', 'trạng từ', 'trang tu'].includes(v)) return 'adv';
  if (['phr', 'phrase', 'phrasal verb', 'cụm từ', 'cum tu'].includes(v)) return 'phrase';
  if (['idm', 'idiom', 'idioms', 'thành ngữ', 'thanh ngu'].includes(v)) return 'idiom';
  if (['other', 'khác', 'khac'].includes(v)) return 'other';
  return 'other';
}

export function splitListField(raw: unknown): string[] {
  const str = String(raw ?? '').trim();
  if (!str) return [];
  return str
    .split(/[,;\n|]+/)
    .map((s) => s.trim())
    .filter(Boolean);
}

function parseMatrixToVocab(matrix: unknown[][]): ParsedVocabImport {
  const nonEmptyRows = matrix.filter(
    (row) => Array.isArray(row) && row.some((cell) => String(cell ?? '').trim() !== '')
  );

  if (nonEmptyRows.length === 0) {
    return { rows: [], matchedColumns: [], skippedRows: 0, hasHeader: false };
  }

  const firstRow = nonEmptyRows[0];
  const headerMapping = new Map<number, CanonicalField>();
  firstRow.forEach((cell, idx) => {
    const matched = matchHeaderField(cell);
    if (matched && !Array.from(headerMapping.values()).includes(matched)) {
      headerMapping.set(idx, matched);
    }
  });

  const hasHeader = headerMapping.has(0) || headerMapping.size >= 2;
  const dataRows = hasHeader ? nonEmptyRows.slice(1) : nonEmptyRows;

  const positionalFullOrder: CanonicalField[] = [
    'word',
    'definitionEn',
    'meaning',
    'example',
    'partOfSpeech',
    'collocations',
    'synonyms',
  ];

  const matchedColumns = hasHeader
    ? Array.from(headerMapping.values()).map((f) => FIELD_LABELS[f])
    : ['Word', 'Definition (EN) / Vietnamese', 'Example Sentence', 'Word Type', 'Collocations', 'Synonyms'];

  const rows: ImportedVocabRow[] = [];
  let skippedRows = 0;

  for (const rawRow of dataRows) {
    const getVal = (field: CanonicalField): string => {
      if (hasHeader) {
        for (const [colIdx, f] of headerMapping.entries()) {
          if (f === field) {
            return String(rawRow[colIdx] ?? '').trim();
          }
        }
        return '';
      }
      // Headerless fallback:
      // If <= 3 columns, treat as: Word | Vietnamese | Example (legacy pipe/tab format)
      if (rawRow.length <= 3) {
        if (field === 'word') return String(rawRow[0] ?? '').trim();
        if (field === 'meaning') return String(rawRow[1] ?? '').trim();
        if (field === 'example') return String(rawRow[2] ?? '').trim();
        return '';
      }
      const posIdx = positionalFullOrder.indexOf(field);
      return posIdx >= 0 ? String(rawRow[posIdx] ?? '').trim() : '';
    };

    const word = getVal('word');
    if (!word) {
      skippedRows += 1;
      continue;
    }

    rows.push({
      word,
      definitionEn: getVal('definitionEn'),
      meaning: getVal('meaning'),
      example: getVal('example'),
      partOfSpeech: normalizePartOfSpeech(getVal('partOfSpeech')),
      collocations: splitListField(getVal('collocations')),
      synonyms: splitListField(getVal('synonyms')),
      phonetic: getVal('phonetic'),
      exampleTranslation: getVal('exampleTranslation'),
    });
  }

  return { rows, matchedColumns, skippedRows, hasHeader };
}

function parseCsvMatrix(csvText: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let inQuotes = false;

  for (let i = 0; i < csvText.length; i += 1) {
    const ch = csvText[i];
    if (inQuotes) {
      if (ch === '"') {
        if (csvText[i + 1] === '"') {
          field += '"';
          i += 1;
        } else {
          inQuotes = false;
        }
      } else {
        field += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(field.trim());
      field = '';
    } else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && csvText[i + 1] === '\n') i += 1;
      row.push(field.trim());
      if (row.some(Boolean)) rows.push(row);
      row = [];
      field = '';
    } else {
      field += ch;
    }
  }
  row.push(field.trim());
  if (row.some(Boolean)) rows.push(row);
  return rows;
}

export async function parseSpreadsheetFile(file: File): Promise<ParsedVocabImport> {
  const XLSX = await import('xlsx');
  const lower = file.name.toLowerCase();
  let workbook: import('xlsx').WorkBook;

  if (lower.endsWith('.csv') || lower.endsWith('.tsv') || lower.endsWith('.txt')) {
    const text = await file.text();
    // Strip UTF-8 BOM if present
    const cleaned = text.replace(/^\uFEFF/, '');
    workbook = XLSX.read(cleaned, { type: 'string' });
  } else {
    const buffer = await file.arrayBuffer();
    workbook = XLSX.read(buffer, { type: 'array' });
  }

  const firstSheetName = workbook.SheetNames[0];
  if (!firstSheetName) {
    return { rows: [], matchedColumns: [], skippedRows: 0, hasHeader: false };
  }
  const sheet = workbook.Sheets[firstSheetName];
  const matrix = XLSX.utils.sheet_to_json<unknown[]>(sheet, { header: 1, defval: '' });
  return parseMatrixToVocab(matrix);
}

export function parseTabularText(rawText: string): ParsedVocabImport {
  const lines = rawText
    .replace(/^\uFEFF/, '')
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  if (lines.length === 0) {
    return { rows: [], matchedColumns: [], skippedRows: 0, hasHeader: false };
  }

  const usesPipe = lines.some((l) => l.includes('|'));
  const usesTab = lines.some((l) => l.includes('\t'));

  if (usesPipe || usesTab) {
    const sep = usesTab ? '\t' : '|';
    const matrix = lines.map((line) => line.split(sep).map((cell) => cell.trim()));
    return parseMatrixToVocab(matrix);
  }

  const matrix = parseCsvMatrix(lines.join('\n'));
  return parseMatrixToVocab(matrix);
}

export function downloadVocabTemplate(format: 'xlsx' | 'csv'): void {
  const headers = [
    'Word',
    'Definition (EN)',
    'Vietnamese (nghĩa tiếng Việt)',
    'Example Sentence',
    'Word Type',
    'Collocations',
    'Synonyms',
  ];
  const sampleRows = [
    [
      'articulate',
      'to express an idea or feeling clearly and effectively',
      'diễn đạt rõ ràng, mạch lạc',
      'She can articulate complex ideas in simple terms.',
      'verb',
      'articulate clearly, articulate a vision',
      'express, convey, state',
    ],
    [
      'resilient',
      'able to recover quickly from difficult conditions',
      'kiên cường, phục hồi nhanh',
      'Small teams stay resilient when they adapt quickly.',
      'adj',
      'highly resilient, resilient mindset',
      'adaptable, tough, flexible',
    ],
  ];

  if (format === 'csv') {
    const escapeCsv = (cell: string) =>
      /[",\n\r]/.test(cell) ? `"${cell.replace(/"/g, '""')}"` : cell;
    const csvLines = [headers, ...sampleRows].map((r) => r.map(escapeCsv).join(',')).join('\r\n');
    const csv = '\uFEFF' + csvLines;
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'vocab-import-template.csv';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    return;
  }

  void import('xlsx').then((XLSX) => {
    const worksheet = XLSX.utils.aoa_to_sheet([headers, ...sampleRows]);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Vocabulary');
    XLSX.writeFile(workbook, 'vocab-import-template.xlsx');
  });
}
