export async function callGeminiPrompt(apiKey: string, prompt: string): Promise<string> {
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
        temperature: 0.7,
        maxOutputTokens: 900,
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
