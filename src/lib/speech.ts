export function speakText(
  text: string,
  options: { lang?: 'en-US' | 'en-GB'; rate?: number; volume?: number; onEnd?: () => void } = {}
): void {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    options.onEnd?.();
    return;
  }

  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = options.lang ?? 'en-US';
  utterance.rate = options.rate ?? 1;
  utterance.volume = Math.max(0, Math.min(1, options.volume ?? 1));

  const voices = window.speechSynthesis.getVoices();
  const preferred = voices.find((v) => v.lang === utterance.lang) || voices.find((v) => v.lang.startsWith('en'));
  if (preferred) {
    utterance.voice = preferred;
  }

  utterance.onend = () => options.onEnd?.();
  utterance.onerror = () => options.onEnd?.();
  window.speechSynthesis.speak(utterance);
}

export function pauseSpeaking(): void {
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    window.speechSynthesis.pause();
  }
}

export function resumeSpeaking(): void {
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    window.speechSynthesis.resume();
  }
}

export function stopSpeaking(): void {
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    window.speechSynthesis.cancel();
  }
}

export function splitTextIntoSpeechChunks(text: string): string[] {
  const cleaned = text.replace(/\s+/g, ' ').trim();
  if (!cleaned) return [];
  const raw = cleaned.match(/[^.!?\n]+[.!?\n]+|[^.!?\n]+$/g) ?? [cleaned];
  return raw.map((s) => s.trim()).filter(Boolean);
}

interface SpeechRecognitionInstance {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((event: SpeechRecognitionResultEventLike) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

interface SpeechRecognitionResultEventLike {
  resultIndex: number;
  results: {
    length: number;
    [index: number]: {
      isFinal: boolean;
      [subIndex: number]: { transcript: string };
    };
  };
}

export function isSpeechRecognitionSupported(): boolean {
  if (typeof window === 'undefined') return false;
  const w = window as unknown as Record<string, unknown>;
  return Boolean(w.SpeechRecognition || w.webkitSpeechRecognition);
}

export function startSpeechRecognition(callbacks: {
  lang?: string;
  continuous?: boolean;
  onResult: (transcript: string, isFinal: boolean) => void;
  onError?: (message: string) => void;
  onEnd?: () => void;
}): () => void {
  const w = window as unknown as {
    SpeechRecognition?: new () => SpeechRecognitionInstance;
    webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
  };

  const Ctor = w.SpeechRecognition || w.webkitSpeechRecognition;
  if (!Ctor) {
    callbacks.onError?.('Trình duyệt này chưa hỗ trợ Web Speech Recognition (khuyên dùng Chrome hoặc Edge).');
    return () => {};
  }

  const recognition = new Ctor();
  recognition.lang = callbacks.lang ?? 'en-US';
  recognition.continuous = callbacks.continuous ?? false;
  recognition.interimResults = true;

  let accumulated = '';

  recognition.onresult = (event) => {
    let interim = '';
    for (let i = event.resultIndex; i < event.results.length; i += 1) {
      const piece = event.results[i][0]?.transcript ?? '';
      if (event.results[i].isFinal) {
        accumulated += (accumulated ? ' ' : '') + piece.trim();
      } else {
        interim += piece;
      }
    }
    const combined = [accumulated, interim.trim()].filter(Boolean).join(' ');
    callbacks.onResult(combined, !interim);
  };

  recognition.onerror = (event) => {
    callbacks.onError?.(`Lỗi micro/nhận diện giọng nói: ${event.error}`);
  };

  recognition.onend = () => {
    callbacks.onEnd?.();
  };

  recognition.start();
  return () => {
    try {
      recognition.stop();
    } catch {
      // Ignore stop error if already stopped
    }
  };
}

export function normalizeEnglishText(input: string): string {
  return input
    .toLowerCase()
    .replace(/[’']/g, "'")
    .replace(/[^a-z0-9'\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export interface WordComparisonResult {
  accuracy: number;
  tokens: { word: string; matched: boolean }[];
}

export function compareEnglishAttempt(expected: string, actual: string): WordComparisonResult {
  const expectedWords = normalizeEnglishText(expected).split(' ').filter(Boolean);
  const actualWords = normalizeEnglishText(actual).split(' ').filter(Boolean);

  if (expectedWords.length === 0) {
    return { accuracy: 0, tokens: [] };
  }

  const actualSet = new Set(actualWords);
  let matchedCount = 0;
  const tokens = expectedWords.map((word, idx) => {
    const exactPosition = actualWords[idx] === word;
    const nearbyMatch =
      exactPosition ||
      actualWords[idx - 1] === word ||
      actualWords[idx + 1] === word ||
      actualSet.has(word);
    if (nearbyMatch) matchedCount += 1;
    return { word, matched: nearbyMatch };
  });

  const accuracy = Math.round((matchedCount / expectedWords.length) * 100);
  return { accuracy, tokens };
}
