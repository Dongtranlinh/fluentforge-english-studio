import { ListeningSubtitleLine } from '../types';

export function extractYouTubeVideoId(url: string): string | null {
  if (!url) return null;
  const trimmed = url.trim();
  if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) return trimmed;
  const patterns = [
    /youtu\.be\/([a-zA-Z0-9_-]{11})/,
    /youtube\.com\/watch\?v=([a-zA-Z0-9_-]{11})/,
    /youtube\.com\/embed\/([a-zA-Z0-9_-]{11})/,
    /youtube\.com\/shorts\/([a-zA-Z0-9_-]{11})/,
    /[?&]v=([a-zA-Z0-9_-]{11})/,
  ];
  for (const p of patterns) {
    const match = trimmed.match(p);
    if (match?.[1]) return match[1];
  }
  return null;
}

function parseTimeToSeconds(raw: string): number | undefined {
  const cleaned = raw.trim().replace(',', '.');
  const parts = cleaned.split(':').map(Number);
  if (parts.some((n) => Number.isNaN(n))) return undefined;
  if (parts.length === 3) {
    return Math.floor(parts[0] * 3600 + parts[1] * 60 + parts[2]);
  }
  if (parts.length === 2) {
    return Math.floor(parts[0] * 60 + parts[1]);
  }
  return undefined;
}

/**
 * Parses SRT, WebVTT, or plain English transcript text into ListeningSubtitleLine[].
 */
export function parseTranscriptText(rawText: string): ListeningSubtitleLine[] {
  const normalized = rawText.replace(/\r\n/g, '\n').trim();
  if (!normalized) return [];

  const stamp = Date.now().toString(36);
  const hasSrtOrVttArrows = /-->/.test(normalized);

  if (hasSrtOrVttArrows) {
    const blocks = normalized.replace(/^WEBVTT[^\n]*\n+/i, '').split(/\n{2,}/);
    const lines: ListeningSubtitleLine[] = [];

    for (const block of blocks) {
      const rows = block
        .split('\n')
        .map((r) => r.trim())
        .filter(Boolean);
      const timeIdx = rows.findIndex((r) => r.includes('-->'));
      if (timeIdx === -1) continue;

      const [startRaw, endRaw] = rows[timeIdx].split('-->');
      const startSec = parseTimeToSeconds(startRaw);
      const endSec = parseTimeToSeconds(endRaw.split(' ')[0]);
      const text = rows
        .slice(timeIdx + 1)
        .join(' ')
        .replace(/<[^>]+>/g, '')
        .replace(/\s+/g, ' ')
        .trim();
      if (!text) continue;

      lines.push({
        id: `ln-${stamp}-${lines.length + 1}`,
        text,
        translationVi: '',
        startSec,
        endSec,
      });
    }

    if (lines.length > 0) return lines;
  }

  // Plain text: split by line breaks or sentences
  const rawParagraphs = normalized
    .split(/\n+/)
    .map((p) => p.trim())
    .filter(Boolean);

  const sentences: string[] = [];
  for (const para of rawParagraphs) {
    // Strip optional leading timestamps like [00:12] or 00:12
    const cleanPara = para.replace(/^\[?\d{1,2}:\d{2}(?::\d{2})?\]?\s*/, '').trim();
    if (!cleanPara) continue;
    const splitSentences = cleanPara.match(/[^.!?]+[.!?]+(?:\s|$)|[^.!?]+$/g);
    if (splitSentences && splitSentences.length > 1) {
      for (const s of splitSentences) {
        const t = s.trim();
        if (t) sentences.push(t);
      }
    } else {
      sentences.push(cleanPara);
    }
  }

  return sentences.map((text, idx) => ({
    id: `ln-${stamp}-${idx + 1}`,
    text,
    translationVi: '',
  }));
}

export async function fetchYouTubeMetadata(
  youtubeUrlOrId: string
): Promise<{ title?: string; author?: string; thumbnailUrl?: string }> {
  const id = extractYouTubeVideoId(youtubeUrlOrId);
  if (!id) return {};
  const watchUrl = `https://www.youtube.com/watch?v=${id}`;
  const fallbackThumb = `https://img.youtube.com/vi/${id}/hqdefault.jpg`;

  try {
    const res = await fetch(
      `https://www.youtube.com/oembed?url=${encodeURIComponent(watchUrl)}&format=json`
    );
    if (!res.ok) {
      return { thumbnailUrl: fallbackThumb };
    }
    const data = (await res.json()) as {
      title?: string;
      author_name?: string;
      thumbnail_url?: string;
    };
    return {
      title: data.title?.trim(),
      author: data.author_name?.trim(),
      thumbnailUrl: data.thumbnail_url || fallbackThumb,
    };
  } catch {
    return { thumbnailUrl: fallbackThumb };
  }
}

export function formatSecondsClock(sec: number): string {
  if (!Number.isFinite(sec) || sec < 0) return '00:00';
  const total = Math.floor(sec);
  const mins = Math.floor(total / 60);
  const secs = total % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}
