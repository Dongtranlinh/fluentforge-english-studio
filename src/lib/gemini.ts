import {
  CefrLevel,
  IeltsDialogueItem,
  IeltsPart,
  ListeningQuizQuestion,
  ListeningSubtitleLine,
  ListeningVocabSuggestion,
  ReadingPassage,
} from '../types';

export async function callGeminiPrompt(
  apiKey: string,
  prompt: string,
  options?: { maxOutputTokens?: number; temperature?: number }
): Promise<string> {
  if (!apiKey.trim()) {
    throw new Error('Chưa nhập Gemini API Key trong phần Cài đặt.');
  }

  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(
    apiKey.trim()
  )}`;

  const res = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: {
        temperature: options?.temperature ?? 0.7,
        maxOutputTokens: options?.maxOutputTokens ?? 900,
      },
    }),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Gemini API lỗi (${res.status}): ${errText.slice(0, 200)}`);
  }

  const data = (await res.json()) as {
    candidates?: { content?: { parts?: { text?: string }[] } }[];
  };
  const text = data.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
  if (!text) {
    throw new Error('Không nhận được phản hồi từ Gemini.');
  }
  return text;
}

export async function getConversationReply(params: {
  apiKey: string;
  topicTitle: string;
  history: { role: 'user' | 'model'; text: string }[];
  targetWords: string[];
}): Promise<string> {
  const historyText = params.history
    .map((m) => `${m.role === 'user' ? 'Learner' : 'Partner'}: ${m.text}`)
    .join('\n');

  const prompt = `You are a friendly English conversation partner helping a Vietnamese learner practice speaking/writing in English.
Topic: "${params.topicTitle}"
Target vocabulary to encourage naturally: ${params.targetWords.slice(0, 8).join(', ') || 'general natural expressions'}

Conversation so far:
${historyText}

Respond in 2-3 natural English sentences that keep the conversation going and ask 1 follow-up question. Then add a short section starting with "💡 Quick Tip (VI):" with 1 brief Vietnamese suggestion to make their last message sound more natural.`;

  return callGeminiPrompt(params.apiKey, prompt);
}

export async function evaluateDeliberatePractice(params: {
  apiKey: string;
  sourceTitle: string;
  sourceExcerpt: string;
  targetWords: string[];
  speakTranscript: string;
  rewriteText: string;
}): Promise<string> {
  const prompt = `You are an English Deliberate Practice coach for a Vietnamese learner.
Source material title: "${params.sourceTitle}"
Source excerpt: "${params.sourceExcerpt.slice(0, 1200)}"
Target new vocabulary noted by the learner: ${params.targetWords.join(', ') || 'None specified'}

Learner's Speak Out Loud transcript:
"${params.speakTranscript || '(Not recorded)'}"

Learner's Rewrite in their own words:
"${params.rewriteText || '(Empty)'}"

Provide concise, actionable feedback in Vietnamese + English examples with these 4 parts:
1. **Điểm làm tốt** (what is clear and natural)
2. **Sửa lỗi ngữ pháp & diễn đạt** (quote awkward phrases -> give improved native version)
3. **Cách dùng từ mới vừa note** (did they use the target words accurately? suggest 1-2 sentences using the missing ones)
4. **Phiên bản nâng cấp gợi ý (C1 natural version)** (short 3-5 sentence rewrite model).`;

  return callGeminiPrompt(params.apiKey, prompt);
}

export async function evaluateTranslation(params: {
  apiKey: string;
  direction: 'vi-en' | 'en-vi';
  sourceText: string;
  referenceText: string;
  userTranslation: string;
}): Promise<string> {
  const dirLabel =
    params.direction === 'vi-en' ? 'Vietnamese to English' : 'English to Vietnamese';

  const prompt = `You are a bilingual English-Vietnamese translation coach.
Task: Grade the learner's ${dirLabel} translation.

Source text:
"${params.sourceText}"

Reference translation (for comparison, accept other natural correct phrasings):
"${params.referenceText}"

Learner's translation:
"${params.userTranslation}"

Respond concisely in Vietnamese with 4 bullet sections:
1. **Điểm ước lượng**: X/10
2. **Độ chính xác ý nghĩa**: nhận xét ngắn những chỗ dịch đúng hoặc thiếu/sai ý
3. **Ngữ pháp & cách dùng từ**: sửa cụ thể lỗi sai (nếu có) và gợi ý từ/cụm tự nhiên hơn
4. **Bản dịch mượt gợi ý**: 1 bản dịch chuẩn tự nhiên.`;

  return callGeminiPrompt(params.apiKey, prompt);
}

export async function generateTranslationPassage(params: {
  apiKey: string;
  topicName: string;
  level: string;
}): Promise<{ titleEn: string; titleVi: string; enText: string; viSample: string }> {
  const prompt = `Create a short natural English reading paragraph (around 70-100 words) for Vietnamese learners at CEFR level ${params.level} on the topic "${params.topicName}".
Return ONLY valid JSON without markdown code fences in this exact shape:
{"titleEn":"...","titleVi":"...","enText":"...","viSample":"..."}`;

  const raw = await callGeminiPrompt(params.apiKey, prompt);
  const cleaned = raw.replace(/^```json\s*/i, '').replace(/```$/i, '').trim();
  const parsed = JSON.parse(cleaned) as {
    titleEn?: string;
    titleVi?: string;
    enText?: string;
    viSample?: string;
  };
  if (!parsed.enText || !parsed.viSample) {
    throw new Error('Phản hồi AI không đúng định dạng bài dịch.');
  }
  return {
    titleEn: parsed.titleEn ?? params.topicName,
    titleVi: parsed.titleVi ?? params.topicName,
    enText: parsed.enText,
    viSample: parsed.viSample,
  };
}

export async function generateClozePassageByAi(params: {
  apiKey: string;
  topicTitle: string;
  kind: 'paragraph' | 'dialogue';
  targetWords: { word: string; meaning: string }[];
}): Promise<{ title: string; templateText: string }> {
  const vocabList = params.targetWords
    .slice(0, 8)
    .map((w) => `- ${w.word}${w.meaning ? ` (${w.meaning})` : ''}`)
    .join('\n');

  const prompt = `Create a natural English ${
    params.kind === 'dialogue' ? 'short dialogue between 2 speakers' : 'reading paragraph (70-110 words)'
  } on the topic "${params.topicTitle}".
You MUST include as many of these exact target words/phrases as possible, and wrap EACH target word/phrase inside double square brackets like [[word]] so the learner can fill in the blanks:
${vocabList || '- general vocabulary'}

Return ONLY valid JSON without markdown code fences:
{"title":"Short Vietnamese + English title","templateText":"Text with [[word]] blanks..."}`;

  const raw = await callGeminiPrompt(params.apiKey, prompt, {
    maxOutputTokens: 1000,
    temperature: 0.7,
  });
  const cleaned = raw.replace(/^```json\s*/i, '').replace(/```$/i, '').trim();
  const parsed = JSON.parse(cleaned) as { title?: string; templateText?: string };
  if (!parsed.templateText?.trim()) {
    throw new Error('Phản hồi AI không đúng định dạng bài điền từ.');
  }
  return {
    title: parsed.title?.trim() || `AI Cloze: ${params.topicTitle}`,
    templateText: parsed.templateText.trim(),
  };
}

export async function generateReadingPassageByAi(params: {
  apiKey: string;
  topicId: string;
  topicTitle: string;
  targetWords: { word: string; meaning: string }[];
}): Promise<Omit<ReadingPassage, 'id'>> {
  const vocabList = params.targetWords
    .slice(0, 8)
    .map((w) => `- ${w.word}${w.meaning ? ` (${w.meaning})` : ''}`)
    .join('\n');

  const prompt = `Create a natural English reading comprehension passage (2 paragraphs, ~120-160 words total, CEFR B2) on the topic "${params.topicTitle}".
Naturally incorporate these target words/phrases (using exact base spelling where natural):
${vocabList || '- general academic expressions'}

Also create 3 multiple-choice comprehension & vocabulary-in-context questions (questions & explanations in Vietnamese, options in Vietnamese or English).
Return ONLY valid JSON without markdown code fences:
{
  "title": "English Passage Title",
  "level": "B2",
  "paragraphs": ["Paragraph 1...", "Paragraph 2..."],
  "targetWords": ["word1", "word2"],
  "questions": [
    {
      "question": "Question text...",
      "options": ["Option A", "Option B", "Option C"],
      "correctIndex": 0,
      "explanation": "Vietnamese explanation..."
    }
  ]
}`;

  const raw = await callGeminiPrompt(params.apiKey, prompt, {
    maxOutputTokens: 1500,
    temperature: 0.7,
  });
  const cleaned = raw.replace(/^```json\s*/i, '').replace(/```$/i, '').trim();
  const parsed = JSON.parse(cleaned) as {
    title?: string;
    level?: 'B1' | 'B2' | 'C1';
    paragraphs?: string[];
    targetWords?: string[];
    questions?: {
      question?: string;
      options?: string[];
      correctIndex?: number;
      explanation?: string;
    }[];
  };

  if (!Array.isArray(parsed.paragraphs) || parsed.paragraphs.length === 0) {
    throw new Error('Phản hồi AI không đúng định dạng bài đọc hiểu.');
  }

  const stamp = Date.now().toString(36);
  return {
    topicId: params.topicId,
    title: parsed.title?.trim() || params.topicTitle,
    level: parsed.level === 'B1' || parsed.level === 'C1' ? parsed.level : 'B2',
    paragraphs: parsed.paragraphs.filter((p) => typeof p === 'string' && p.trim().length > 0),
    targetWords:
      Array.isArray(parsed.targetWords) && parsed.targetWords.length > 0
        ? parsed.targetWords
        : params.targetWords.slice(0, 8).map((w) => w.word),
    questions: (Array.isArray(parsed.questions) ? parsed.questions : [])
      .filter((q) => q.question && Array.isArray(q.options) && q.options.length >= 2)
      .map((q, idx) => ({
        id: `ai-rq-${stamp}-${idx}`,
        question: q.question!,
        options: q.options!,
        correctIndex:
          typeof q.correctIndex === 'number' &&
          q.correctIndex >= 0 &&
          q.correctIndex < q.options!.length
            ? q.correctIndex
            : 0,
        explanation: q.explanation ?? '',
      })),
  };
}

export async function generateIeltsDialogueByAi(params: {
  apiKey: string;
  part: IeltsPart;
  topicId: string;
  topicTitles: string[];
  targetWords: { word: string; meaning: string }[];
}): Promise<IeltsDialogueItem> {
  const partDescriptions: Record<IeltsPart, string> = {
    1: 'IELTS Speaking Part 1 — Short realistic Examiner & Candidate Q&A interview (4-6 short natural turns)',
    2: 'IELTS Speaking Part 2 — Cue Card prompt followed by a cohesive 120-150 word Candidate monologue',
    3: 'IELTS Speaking Part 3 — In-depth analytical Examiner & Candidate discussion (4-6 turns with nuanced arguments)',
  };
  const partLabels: Record<IeltsPart, string> = {
    1: 'Part 1 — Hội thoại ngắn đời sống (IELTS AI)',
    2: 'Part 2 — Độc thoại Cue Card (IELTS AI)',
    3: 'Part 3 — Thảo luận chuyên sâu (IELTS AI)',
  };

  const vocabList =
    params.targetWords.length > 0
      ? params.targetWords
          .slice(0, 10)
          .map((w) => `- ${w.word}${w.meaning ? ` (${w.meaning})` : ''}`)
          .join('\n')
      : '- natural everyday academic expressions';

  const topicLabel = params.topicTitles.join(', ') || 'General English';

  const prompt = `You are an IELTS Speaking & Reading material designer for a Vietnamese English learner.
Task: Create an authentic ${partDescriptions[params.part]} on the topic(s): "${topicLabel}".
You MUST naturally weave in as many of these target vocabulary items as possible (keep their exact base spelling where natural):
${vocabList}

Also create 3 multiple-choice questions testing vocabulary-in-context and comprehension from the dialogue/passage (questions and Vietnamese explanations).
Return ONLY valid JSON without markdown fences in this exact shape:
{
  "title": "Short descriptive title in English + Vietnamese",
  "passage": ["Paragraph or speaker line 1", "Paragraph or speaker line 2"],
  "targetWords": ["word1", "word2"],
  "questions": [
    {
      "question": "Question text in Vietnamese or English",
      "options": ["Option A", "Option B", "Option C"],
      "correctIndex": 0,
      "explanation": "Clear explanation in Vietnamese"
    }
  ]
}`;

  const raw = await callGeminiPrompt(params.apiKey, prompt, {
    maxOutputTokens: 1600,
    temperature: 0.7,
  });
  const cleaned = raw.replace(/^```json\s*/i, '').replace(/```$/i, '').trim();
  const parsed = JSON.parse(cleaned) as {
    title?: string;
    passage?: string[];
    targetWords?: string[];
    questions?: {
      question?: string;
      options?: string[];
      correctIndex?: number;
      explanation?: string;
    }[];
  };

  if (!Array.isArray(parsed.passage) || parsed.passage.length === 0) {
    throw new Error('Phản hồi AI không đúng định dạng đoạn hội thoại IELTS.');
  }

  const stamp = Date.now().toString(36);
  return {
    id: `ai-ielts-${params.part}-${stamp}`,
    part: params.part,
    topicId: params.topicId,
    title: parsed.title?.trim() || `${partLabels[params.part]} — ${topicLabel}`,
    formatLabel: partLabels[params.part],
    passage: parsed.passage.filter((p) => typeof p === 'string' && p.trim().length > 0),
    targetWords: Array.isArray(parsed.targetWords) && parsed.targetWords.length > 0
      ? parsed.targetWords
      : params.targetWords.slice(0, 8).map((w) => w.word),
    questions: (Array.isArray(parsed.questions) ? parsed.questions : [])
      .filter((q) => q.question && Array.isArray(q.options) && q.options.length >= 2)
      .map((q, idx) => ({
        id: `ai-iq-${stamp}-${idx}`,
        question: q.question!,
        options: q.options!,
        correctIndex:
          typeof q.correctIndex === 'number' &&
          q.correctIndex >= 0 &&
          q.correctIndex < q.options!.length
            ? q.correctIndex
            : 0,
        explanation: q.explanation ?? '',
      })),
  };
}

export async function generateListeningQuizByAi(params: {
  apiKey: string;
  title: string;
  level: CefrLevel;
  transcriptText: string;
}): Promise<ListeningQuizQuestion[]> {
  if (!params.apiKey.trim()) {
    throw new Error('Chưa có Gemini API Key. Hãy thêm Key trong phần Cài đặt để tự động tạo câu hỏi Quiz.');
  }
  if (!params.transcriptText.trim()) {
    throw new Error('Video này chưa có phụ đề/transcript nên không thể tự động tạo câu hỏi Quiz.');
  }

  const prompt = `You are an English listening comprehension designer.
Video Title: "${params.title}" (CEFR ${params.level})
Transcript:
"""
${params.transcriptText.slice(0, 3200)}
"""

Task: Generate 5 multiple-choice listening comprehension questions based strictly on this transcript.
- Questions and 3 options each in clear English matching CEFR ${params.level}.
- Include a concise Vietnamese explanation for why the correct answer is right.
Return ONLY valid JSON without markdown fences in this exact array shape:
[
  {
    "question": "...",
    "options": ["...", "...", "..."],
    "correctIndex": 0,
    "explanation": "Giải thích ngắn gọn bằng tiếng Việt..."
  }
]`;

  const raw = await callGeminiPrompt(params.apiKey, prompt, {
    maxOutputTokens: 1600,
    temperature: 0.5,
  });

  const cleaned = raw.replace(/^```json\s*/i, '').replace(/```$/i, '').trim();
  let parsed: unknown;
  try {
    parsed = JSON.parse(cleaned);
  } catch {
    throw new Error('AI trả về định dạng JSON không hợp lệ khi tạo câu hỏi Quiz. Hãy thử lại.');
  }

  if (!Array.isArray(parsed) || parsed.length === 0) {
    throw new Error('Không tạo được câu hỏi trắc nghiệm từ nội dung video này.');
  }

  const stamp = Date.now().toString(36);
  const questions = (
    parsed as {
      question?: string;
      options?: string[];
      correctIndex?: number;
      explanation?: string;
    }[]
  )
    .filter((q) => q.question && Array.isArray(q.options) && q.options.length >= 2)
    .map((q, idx) => ({
      id: `lq-${stamp}-${idx}`,
      question: q.question!.trim(),
      options: q.options!.map((o) => String(o).trim()),
      correctIndex:
        typeof q.correctIndex === 'number' &&
        q.correctIndex >= 0 &&
        q.correctIndex < q.options!.length
          ? q.correctIndex
          : 0,
      explanation: q.explanation?.trim() ?? '',
    }));

  if (questions.length === 0) {
    throw new Error('Danh sách câu hỏi AI tạo ra bị rỗng hoặc thiếu đáp án.');
  }

  return questions;
}

export async function enrichListeningTranscriptByAi(params: {
  apiKey: string;
  title: string;
  rawLines: string[];
}): Promise<{
  titleVi: string;
  lines: Pick<ListeningSubtitleLine, 'text' | 'translationVi' | 'ipa'>[];
  vocabSuggestions: ListeningVocabSuggestion[];
}> {
  if (!params.apiKey.trim()) {
    throw new Error('Chưa có Gemini API Key.');
  }
  const numbered = params.rawLines
    .slice(0, 40)
    .map((l, i) => `${i + 1}. ${l}`)
    .join('\n');

  const prompt = `Translate each numbered English subtitle line below into natural Vietnamese, provide a short Vietnamese title for "${params.title}", and extract 4-6 key vocabulary words/phrases.
Lines:
${numbered}

Return ONLY valid JSON without markdown fences:
{
  "titleVi": "...",
  "translations": ["Vietnamese line 1", "Vietnamese line 2"],
  "vocabSuggestions": [
    {"word": "...", "partOfSpeech": "noun|verb|adj|adv|phrase", "meaning": "...", "example": "..."}
  ]
}`;

  const raw = await callGeminiPrompt(params.apiKey, prompt, {
    maxOutputTokens: 2000,
    temperature: 0.4,
  });
  const cleaned = raw.replace(/^```json\s*/i, '').replace(/```$/i, '').trim();
  const parsed = JSON.parse(cleaned) as {
    titleVi?: string;
    translations?: string[];
    vocabSuggestions?: ListeningVocabSuggestion[];
  };

  return {
    titleVi: parsed.titleVi?.trim() || params.title,
    lines: params.rawLines.map((text, idx) => ({
      text,
      translationVi: parsed.translations?.[idx]?.trim() ?? '',
    })),
    vocabSuggestions: Array.isArray(parsed.vocabSuggestions) ? parsed.vocabSuggestions : [],
  };
}
