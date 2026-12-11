import { KbExercise, KbLesson, KbReference, KbTopic } from './types';

/**
 * Normalizes Vietnamese text (strips diacritics, converts đ/Đ -> d, lowercases)
 * so learners can search "khau hao", "tt32", "dong tien", "PMT" with or without accents.
 */
export function normalizeViSearch(input: string): string {
  return (input || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[đĐ]/g, 'd')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

export interface GlobalSearchHit {
  id: string;
  kind: 'reference' | 'lesson' | 'exercise';
  title: string;
  subtitle: string;
  badge: string;
  topicSlug?: string;
  refCode?: string;
  score: number;
}

export function runKnowledgeSearch(params: {
  query: string;
  topics: KbTopic[];
  references: KbReference[];
  lessons: KbLesson[];
  exercises: KbExercise[];
  limit?: number;
}): GlobalSearchHit[] {
  const qNorm = normalizeViSearch(params.query);
  if (!qNorm) return [];

  const tokens = qNorm.split(' ').filter(Boolean);
  const topicMap = new Map(params.topics.map((t) => [t.slug, t.title]));
  const hits: GlobalSearchHit[] = [];

  const scoreMatch = (primary: string, secondary: string): number => {
    const pNorm = normalizeViSearch(primary);
    const sNorm = normalizeViSearch(secondary);
    let score = 0;

    for (const tok of tokens) {
      const inP = pNorm.includes(tok);
      const inS = sNorm.includes(tok);
      if (!inP && !inS) return 0; // All tokens must match somewhere
      if (pNorm === tok) score += 25;
      else if (pNorm.startsWith(tok)) score += 15;
      else if (inP) score += 10;
      if (inS) score += 3;
    }
    return score;
  };

  for (const ref of params.references) {
    const primary = `${ref.code} ${ref.symbolNotation} ${ref.docNumber} ${ref.title}`;
    const secondary = `${ref.summaryMd} ${ref.contentMd} ${ref.tags.join(' ')}`;
    const score = scoreMatch(primary, secondary);
    if (score > 0) {
      hits.push({
        id: ref.id,
        kind: 'reference',
        title: ref.symbolNotation ? `[${ref.symbolNotation}] ${ref.title}` : ref.title,
        subtitle: ref.docNumber ? `${ref.code} · ${ref.docNumber}` : ref.code,
        badge:
          ref.refType === 'formula'
            ? 'Công thức'
            : ref.refType === 'symbol'
              ? 'Ký hiệu'
              : ref.refType === 'principle'
                ? 'Nguyên lý'
                : 'Luật & CM',
        refCode: ref.code,
        score,
      });
    }
  }

  for (const lesson of params.lessons) {
    const primary = `${lesson.title} ${lesson.topicSlug}`;
    const secondary = `${lesson.summaryMd} ${lesson.contentMd} ${lesson.refIds.join(' ')}`;
    const score = scoreMatch(primary, secondary);
    if (score > 0) {
      hits.push({
        id: lesson.id,
        kind: 'lesson',
        title: lesson.title,
        subtitle: topicMap.get(lesson.topicSlug) ?? lesson.topicSlug,
        badge: 'Lý thuyết',
        topicSlug: lesson.topicSlug,
        score,
      });
    }
  }

  for (const ex of params.exercises) {
    const plainQuestion = ex.questionMd.replace(/[#*`$]/g, '').slice(0, 110);
    const primary = `${plainQuestion} ${ex.sourceLabel} ${ex.topicSlug}`;
    const secondary = `${ex.questionMd} ${ex.solutionMd} ${ex.refIds.join(' ')}`;
    const score = scoreMatch(primary, secondary);
    if (score > 0) {
      hits.push({
        id: ex.id,
        kind: 'exercise',
        title: plainQuestion.length >= 108 ? `${plainQuestion}...` : plainQuestion,
        subtitle: `${topicMap.get(ex.topicSlug) ?? ex.topicSlug}${
          ex.sourceLabel ? ` · ${ex.sourceLabel}` : ''
        }`,
        badge: ex.type === 'mcq' ? 'Trắc nghiệm' : 'Tự luận',
        topicSlug: ex.topicSlug,
        score,
      });
    }
  }

  hits.sort((a, b) => b.score - a.score);
  return hits.slice(0, params.limit ?? 30);
}
