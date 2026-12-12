import { callGeminiPrompt } from '../../lib/gemini';
import {
  KbExercise,
  KbExerciseType,
  KbLesson,
  KbMcqOptions,
  KbReference,
  KbRefType,
  KbTopic,
  KbValuationApproach,
} from './types';

export interface ImportDryRunReport {
  isValid: boolean;
  errors: string[];
  warnings: string[];
  references: KbReference[];
  lessons: KbLesson[];
  exercises: KbExercise[];
}

function makeDeterministicOrNewId(prefix: string, naturalKey?: string): string {
  if (naturalKey) {
    const slug = naturalKey
      .toLowerCase()
      .replace(/[^a-z0-9-]+/g, '-')
      .replace(/^-+|-+$/g, '');
    if (slug) return `${prefix}-${slug}`;
  }
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

/**
 * Resolves convenient shorthand slugs used in JSON imports (e.g. "bds-chi-phi", "tsvh-thi-truong")
 * to canonical topicSlug + valuation approach automatically!
 */
export function resolveImportedTopicAndApproach(
  rawSlug: string,
  explicitApproach?: string
): { topicSlug: string; approach: KbValuationApproach; methodTag: string } {
  const s = (rawSlug || '').trim().toLowerCase();
  const validApproaches: KbValuationApproach[] = ['general', 'market', 'cost', 'income'];
  let approach: KbValuationApproach = validApproaches.includes(
    explicitApproach as KbValuationApproach
  )
    ? (explicitApproach as KbValuationApproach)
    : 'general';

  if (s.includes('thi-truong') || s.includes('so-sanh') || s.includes('market')) {
    approach = 'market';
  } else if (s.includes('chi-phi') || s.includes('hao-mon') || s.includes('cost')) {
    approach = 'cost';
  } else if (
    s.includes('thu-nhap') ||
    s.includes('von-hoa') ||
    s.includes('dcf') ||
    s.includes('income')
  ) {
    approach = 'income';
  }

  let topicSlug = s;
  if (s.startsWith('bds-')) topicSlug = 'ts-bds';
  else if (s.startsWith('mtb-') || s.startsWith('may-')) topicSlug = 'ts-may-thiet-bi';
  else if (s.startsWith('tsvh-') || s.startsWith('vo-hinh-')) topicSlug = 'ts-vo-hinh';
  else if (s.startsWith('dn-') || s.startsWith('doanh-nghiep-')) topicSlug = 'ts-doanh-nghiep';
  else if (s.startsWith('luat-cm-') || s === 'luat-chuan-muc-tiep-can') topicSlug = 'luat-hanh-nghe';

  const methodTag = s.includes('tong-hop') ? 'tong-hop' : '';
  return { topicSlug, approach, methodTag };
}

function checkUnbalancedDollarMath(md: string): boolean {
  if (!md) return false;
  // Strip code blocks and escaped \$
  const stripped = md
    .replace(/```[\s\S]*?```/g, '')
    .replace(/`[^`]*`/g, '')
    .replace(/\\\$/g, '')
    .replace(/\$\$[\s\S]*?\$\$/g, '');
  const singles = stripped.match(/\$/g);
  return Boolean(singles && singles.length % 2 !== 0);
}

export function validateAndPrepareImportJson(params: {
  rawJson: string;
  domainId: string;
  existingTopics: KbTopic[];
  existingReferences: KbReference[];
  defaultTopicSlug?: string;
}): ImportDryRunReport {
  const report: ImportDryRunReport = {
    isValid: false,
    errors: [],
    warnings: [],
    references: [],
    lessons: [],
    exercises: [],
  };

  let parsed: unknown;
  try {
    parsed = JSON.parse(params.rawJson);
  } catch (err) {
    report.errors.push(
      `Cú pháp JSON không hợp lệ: ${err instanceof Error ? err.message : 'Lỗi đọc JSON'}`
    );
    return report;
  }

  const now = new Date().toISOString();
  const knownTopicSlugs = new Set(params.existingTopics.map((t) => t.slug));
  const knownRefCodes = new Set(params.existingReferences.map((r) => r.code));

  let rawRefs: Array<Record<string, unknown>> = [];
  let rawLessons: Array<Record<string, unknown>> = [];
  let rawExercises: Array<Record<string, unknown>> = [];

  if (Array.isArray(parsed)) {
    // Auto-detect item kind in flat JSON array
    for (const item of parsed) {
      if (!item || typeof item !== 'object') continue;
      const obj = item as Record<string, unknown>;
      if ('question_md' in obj || 'questionMd' in obj || 'options' in obj) {
        rawExercises.push(obj);
      } else if ('code' in obj || 'ref_type' in obj || 'refType' in obj) {
        rawRefs.push(obj);
      } else if ('content_md' in obj || 'contentMd' in obj) {
        rawLessons.push(obj);
      }
    }
  } else if (parsed && typeof parsed === 'object') {
    const bundle = parsed as Record<string, unknown>;
    if (Array.isArray(bundle.references)) rawRefs = bundle.references as Record<string, unknown>[];
    if (Array.isArray(bundle.lessons)) rawLessons = bundle.lessons as Record<string, unknown>[];
    if (Array.isArray(bundle.exercises))
      rawExercises = bundle.exercises as Record<string, unknown>[];
  }

  if (rawRefs.length === 0 && rawLessons.length === 0 && rawExercises.length === 0) {
    report.errors.push(
      'Không tìm thấy bản ghi hợp lệ nào (cần mảng câu hỏi có question_md, bài học có content_md, hoặc thẻ tra cứu có code).'
    );
    return report;
  }

  const validRefTypes: KbRefType[] = [
    'law',
    'decree',
    'circular',
    'standard',
    'principle',
    'formula',
    'symbol',
  ];

  // 1. Parse References
  rawRefs.forEach((r, idx) => {
    const code = String(r.code ?? '').trim();
    const title = String(r.title ?? '').trim();
    if (!code || !title) {
      report.errors.push(`Thẻ tra cứu #${idx + 1}: Thiếu "code" hoặc "title".`);
      return;
    }
    const refTypeRaw = String(r.ref_type ?? r.refType ?? 'law').trim() as KbRefType;
    const refType = validRefTypes.includes(refTypeRaw) ? refTypeRaw : 'law';
    const summaryMd = String(r.summary_md ?? r.summaryMd ?? '').trim();
    const contentMd = String(r.content_md ?? r.contentMd ?? '').trim();

    if (checkUnbalancedDollarMath(summaryMd) || checkUnbalancedDollarMath(contentMd)) {
      report.warnings.push(
        `Thẻ tra cứu [${code}]: Có dấu $ lẻ (nếu là ký hiệu tiền tệ USD hãy viết \\$ để không lẫn công thức LaTeX).`
      );
    }

    knownRefCodes.add(code);
    report.references.push({
      id: typeof r.id === 'string' && r.id ? r.id : makeDeterministicOrNewId('ref', code),
      domainId: params.domainId,
      code,
      refType,
      docNumber: String(r.doc_number ?? r.docNumber ?? '').trim(),
      effectiveStatus: 'active',
      symbolNotation: String(r.symbol_notation ?? r.symbolNotation ?? '').trim(),
      title,
      summaryMd,
      contentMd,
      relatedRefCodes: Array.isArray(r.related_ref_codes ?? r.relatedRefCodes)
        ? ((r.related_ref_codes ?? r.relatedRefCodes) as unknown[]).map(String)
        : [],
      tags: Array.isArray(r.tags) ? r.tags.map(String) : [],
      sortOrder: idx,
      isSeed: false,
      createdAt: now,
      updatedAt: now,
    });
  });

  // 2. Parse Lessons
  rawLessons.forEach((l, idx) => {
    const title = String(l.title ?? '').trim();
    const contentMd = String(l.content_md ?? l.contentMd ?? '').trim();
    const rawTopic = String(l.topic_slug ?? l.topicSlug ?? params.defaultTopicSlug ?? '').trim();
    if (!title || !contentMd || !rawTopic) {
      report.errors.push(`Bài lý thuyết #${idx + 1}: Thiếu "title", "topic_slug" hoặc "content_md".`);
      return;
    }
    const { topicSlug, approach, methodTag } = resolveImportedTopicAndApproach(
      rawTopic,
      typeof l.approach === 'string' ? l.approach : undefined
    );
    if (!knownTopicSlugs.has(topicSlug)) {
      report.warnings.push(`Bài lý thuyết "${title}": topic_slug "${topicSlug}" chưa có sẵn trong cây danh mục.`);
    }
    const refIds = Array.isArray(l.ref_ids ?? l.refIds)
      ? ((l.ref_ids ?? l.refIds) as unknown[]).map((x) => String(x).trim()).filter(Boolean)
      : [];
    for (const code of refIds) {
      if (!knownRefCodes.has(code)) {
        report.warnings.push(`Mã ref_ids "${code}" chưa có trong kho tra cứu (vẫn cho phép nạp & tạo bổ sung sau).`);
      }
    }

    report.lessons.push({
      id: typeof l.id === 'string' && l.id ? l.id : makeDeterministicOrNewId('les'),
      domainId: params.domainId,
      topicSlug,
      approach,
      methodTag: String(l.method_tag ?? l.methodTag ?? methodTag).trim(),
      title,
      summaryMd: String(l.summary_md ?? l.summaryMd ?? '').trim(),
      contentMd,
      refIds,
      sortOrder: idx,
      isSeed: false,
      createdAt: now,
      updatedAt: now,
    });
  });

  // 3. Parse Exercises (matches exact JSON format from user's specification)
  rawExercises.forEach((e, idx) => {
    const questionMd = String(e.question_md ?? e.questionMd ?? '').trim();
    const rawTopic = String(e.topic_slug ?? e.topicSlug ?? params.defaultTopicSlug ?? '').trim();
    const rawType = String(e.type ?? 'mcq').trim().toLowerCase() as KbExerciseType;
    const type: KbExerciseType = rawType === 'essay' ? 'essay' : 'mcq';

    if (!questionMd || !rawTopic) {
      report.errors.push(`Câu hỏi #${idx + 1}: Thiếu "topic_slug" hoặc "question_md".`);
      return;
    }

    const optionsRaw = (e.options ?? {}) as Record<string, unknown>;
    const options: KbMcqOptions = {};
    for (const [k, v] of Object.entries(optionsRaw)) {
      options[k.trim().toUpperCase()] = String(v ?? '').trim();
    }
    const correctAnswer = String(e.correct_answer ?? e.correctAnswer ?? '')
      .trim()
      .toUpperCase();

    if (type === 'mcq' && (Object.keys(options).length < 2 || !correctAnswer)) {
      report.errors.push(
        `Câu trắc nghiệm #${idx + 1}: Cần tối thiểu 2 lựa chọn trong "options" và trường "correct_answer" (A/B/C/D).`
      );
      return;
    }

    const { topicSlug, approach, methodTag } = resolveImportedTopicAndApproach(
      rawTopic,
      typeof e.approach === 'string' ? e.approach : undefined
    );
    if (!knownTopicSlugs.has(topicSlug)) {
      report.warnings.push(`Câu hỏi #${idx + 1}: topic_slug "${topicSlug}" chưa khớp danh mục sẵn có.`);
    }

    const solutionMd = String(e.solution_md ?? e.solutionMd ?? '').trim();
    if (checkUnbalancedDollarMath(questionMd) || checkUnbalancedDollarMath(solutionMd)) {
      report.warnings.push(
        `Câu hỏi #${idx + 1}: Phát hiện dấu $ lẻ trong đề hoặc lời giải (kiểm tra lại cặp $...$ công thức LaTeX).`
      );
    }

    const refIds = Array.isArray(e.ref_ids ?? e.refIds)
      ? ((e.ref_ids ?? e.refIds) as unknown[]).map((x) => String(x).trim()).filter(Boolean)
      : [];
    for (const code of refIds) {
      if (!knownRefCodes.has(code)) {
        report.warnings.push(
          `Câu #${idx + 1}: Mã tra cứu "${code}" chưa có trong kho Luật/Công thức (bấm vào thẻ sau khi nạp để tạo nhanh).`
        );
      }
    }

    report.exercises.push({
      id: typeof e.id === 'string' && e.id ? e.id : makeDeterministicOrNewId('ex'),
      domainId: params.domainId,
      topicSlug,
      type,
      approach,
      methodTag: String(e.method_tag ?? e.methodTag ?? methodTag).trim(),
      difficulty:
        e.difficulty === 1 || e.difficulty === 3 ? (e.difficulty as 1 | 3) : 2,
      sourceLabel: String(e.source_label ?? e.sourceLabel ?? '').trim(),
      questionMd,
      options,
      correctAnswer,
      solutionMd,
      refIds,
      interactivePayload: null,
      sortOrder: idx,
      isSeed: false,
      createdAt: now,
      updatedAt: now,
    });
  });

  // Deduplicate repeated warnings
  report.warnings = Array.from(new Set(report.warnings));
  report.isValid = report.errors.length === 0;
  return report;
}

export async function convertRawValuationTextToJsonWithAi(params: {
  apiKey: string;
  rawText: string;
  targetKind: 'exercises' | 'references';
  defaultTopicSlug: string;
}): Promise<string> {
  const schemaInstruction =
    params.targetKind === 'exercises'
      ? `Trả về DUY NHẤT một mảng JSON chuẩn (không bọc markdown \`\`\`json) theo mẫu:
[
  {
    "topic_slug": "${params.defaultTopicSlug}",
    "type": "mcq",
    "question_md": "Đề bài hỗ trợ Markdown & công thức LaTeX $...$ (lưu ý nếu là tiền USD hãy viết \\\\$)",
    "options": { "A": "...", "B": "...", "C": "...", "D": "..." },
    "correct_answer": "C",
    "solution_md": "Lời giải từng bước rõ ràng...",
    "ref_ids": ["tt32-chi-phi"]
  }
]
(Nếu là bài tự luận thì "type": "essay", bỏ "options" và "correct_answer").`
      : `Trả về DUY NHẤT một mảng JSON chuẩn (không bọc markdown \`\`\`json) theo mẫu:
[
  {
    "code": "ma-goi-nho-ngan-gon",
    "ref_type": "circular",
    "doc_number": "32/2024/TT-BTC",
    "symbol_notation": "",
    "title": "Tiêu đề điều khoản / chuẩn mực / công thức",
    "summary_md": "Công thức hoặc tóm tắt cốt lõi 1-2 dòng",
    "content_md": "Nội dung chi tiết Markdown + LaTeX...",
    "tags": ["chi-phi", "bds"]
  }
]
(ref_type nhận một trong: "law" | "decree" | "circular" | "standard" | "principle" | "formula" | "symbol").`;

  const prompt = `Bạn là chuyên gia Thẩm định giá Việt Nam (nắm vững Luật Giá 2023, các Thông tư 30, 31, 32, 36, 37, 42/2024/TT-BTC và Toán tài chính).
Hãy chuyển đổi văn bản thô copy từ PDF dưới đây sang JSON học liệu sạch, giữ nguyên toàn bộ số liệu, bảng biểu (chuyển sang bảng Markdown) và công thức toán (chuyển sang LaTeX $...$ hoặc $$...$$).

${schemaInstruction}

VĂN BẢN NGUỒN:
${params.rawText.slice(0, 12000)}`;

  const rawReply = await callGeminiPrompt(params.apiKey, prompt, {
    temperature: 0.2,
    maxOutputTokens: 4096,
  });

  return rawReply
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
}
