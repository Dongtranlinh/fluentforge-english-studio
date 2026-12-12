import { normalizeViSearch } from '../../../../engines/knowledge/searchIndex';
import { KbExercise, KbLesson, KbReference, KbRefType } from '../../../../engines/knowledge/types';
import { OverviewMapRow } from './SectionOverviewMap';
import { SideNavGroup } from './SideNavPortal';

export const REF_TYPE_SHORT: Record<KbRefType, string> = {
  law: 'Luật',
  decree: 'NĐ',
  circular: 'TT',
  standard: 'CM',
  principle: 'NL',
  formula: 'CT',
  symbol: 'KH',
};

const REF_FOCUS_NOTE: Record<KbRefType, string> = {
  law: 'Khung pháp lý & điều cấm',
  decree: 'Thủ tục, mốc hạn & xử phạt',
  circular: 'Quy định hành nghề BTC',
  standard: 'Chuẩn mực TĐGVN bắt buộc',
  principle: 'Nguyên tắc kinh tế cốt lõi',
  formula: 'Công thức áp dụng tính toán',
  symbol: 'Quy ước ký hiệu chuẩn',
};

export function matchesSearchRef(ref: KbReference, normQuery: string): boolean {
  if (!normQuery) return true;
  return normalizeViSearch(
    `${ref.code} ${ref.symbolNotation} ${ref.docNumber} ${ref.title} ${ref.summaryMd} ${ref.contentMd} ${ref.tags.join(' ')}`
  ).includes(normQuery);
}

export function matchesSearchLesson(lesson: KbLesson, normQuery: string): boolean {
  if (!normQuery) return true;
  return normalizeViSearch(
    `${lesson.title} ${lesson.summaryMd} ${lesson.contentMd} ${lesson.methodTag} ${lesson.refIds.join(' ')}`
  ).includes(normQuery);
}

export function matchesSearchExercise(ex: KbExercise, normQuery: string): boolean {
  if (!normQuery) return true;
  const optText = Object.values(ex.options || {}).join(' ');
  return normalizeViSearch(
    `${ex.sourceLabel} ${ex.methodTag} ${ex.questionMd} ${optText} ${ex.solutionMd} ${ex.refIds.join(' ')}`
  ).includes(normQuery);
}

export function shortTitle(text: string, maxLen = 48): string {
  const clean = text.replace(/[#*`$\[\]]/g, '').replace(/\s+/g, ' ').trim();
  return clean.length > maxLen ? `${clean.slice(0, maxLen - 1)}…` : clean;
}

export function buildStandardSectionsNav(params: {
  refs: KbReference[];
  lessons: KbLesson[];
  exercises: KbExercise[];
  showTheory: boolean;
  showExercises: boolean;
  refGroupLabel: string;
}): { mapRows: OverviewMapRow[]; navGroups: SideNavGroup[] } {
  const { refs, lessons, exercises, showTheory, showExercises, refGroupLabel } = params;
  const mapRows: OverviewMapRow[] = [];
  const navGroups: SideNavGroup[] = [
    { anchorId: 'sec-overview-map', label: 'Bản đồ tổng quan' },
  ];

  let groupIdx = 1;

  if (showTheory && refs.length > 0) {
    const gNum = groupIdx++;
    navGroups.push({
      anchorId: 'sec-references',
      label: `${gNum}. ${refGroupLabel}`,
      count: refs.length,
      items: refs.map((r, i) => ({
        anchorId: `ref-card-${r.id}`,
        num: `${gNum}.${i + 1}`,
        label: shortTitle(r.title, 44),
        badge: REF_TYPE_SHORT[r.refType],
      })),
    });
    refs.forEach((r, i) => {
      mapRows.push({
        part: `${gNum}.${i + 1}`,
        anchorId: `ref-card-${r.id}`,
        title: r.title,
        summary: shortTitle(r.summaryMd, 110),
        badge: r.docNumber || REF_TYPE_SHORT[r.refType],
        badgeTone: 'law',
        focusNote: REF_FOCUS_NOTE[r.refType] ?? 'Tra cứu chuẩn',
      });
    });
  }

  if (showTheory && lessons.length > 0) {
    const gNum = groupIdx++;
    navGroups.push({
      anchorId: 'sec-lessons',
      label: `${gNum}. Lý thuyết chuyên đề`,
      count: lessons.length,
      items: lessons.map((l, i) => ({
        anchorId: `lesson-card-${l.id}`,
        num: `${gNum}.${i + 1}`,
        label: shortTitle(l.title, 44),
      })),
    });
    lessons.forEach((l, i) => {
      mapRows.push({
        part: `${gNum}.${i + 1}`,
        anchorId: `lesson-card-${l.id}`,
        title: l.title,
        summary: shortTitle(l.summaryMd, 110),
        badge: l.methodTag || 'Lý thuyết',
        badgeTone: 'neutral',
        focusNote: 'Nền tảng & quy trình thực hành',
      });
    });
  }

  if (showExercises && exercises.length > 0) {
    const gNum = groupIdx++;
    navGroups.push({
      anchorId: 'sec-exercises',
      label: `${gNum}. Bài tập & Tình huống`,
      count: exercises.length,
      items: exercises.map((ex, i) => ({
        anchorId: `ex-card-${ex.id}`,
        num: `${gNum}.${i + 1}`,
        label: ex.sourceLabel ? shortTitle(ex.sourceLabel, 42) : shortTitle(ex.questionMd, 42),
        badge: ex.type === 'mcq' ? 'MCQ' : 'TL',
      })),
    });
    exercises.forEach((ex, i) => {
      mapRows.push({
        part: `${gNum}.${i + 1}`,
        anchorId: `ex-card-${ex.id}`,
        title: ex.sourceLabel || `Câu ${i + 1}`,
        summary: shortTitle(ex.questionMd, 110),
        badge: ex.type === 'mcq' ? 'Trắc nghiệm' : 'Tự luận',
        badgeTone: 'ex',
        focusNote: ex.type === 'mcq' ? 'Bẫy thi & kiểm tra nhanh' : 'Giải chi tiết từng bước',
      });
    });
  }

  return { mapRows, navGroups };
}
