import { SupabaseClient } from '@supabase/supabase-js';
import { getLocalMediaBlob, saveLocalMediaBlob } from './db';

const MEDIA_BUCKET = 'valuation-media';
const LOCAL_MEDIA_PREFIX = 'local-media://';
const objectUrlCache = new Map<string, string>();

function randomMediaId(): string {
  return `img-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

/**
 * Compresses pasted/uploaded screenshots (e.g. cashflow diagrams, spreadsheet tables)
 * to sharp WebP (max 1600px, quality 0.84) to cut size by ~85-90% without losing legibility.
 */
export async function compressImageToWebP(
  file: Blob,
  maxDimension = 1600,
  quality = 0.84
): Promise<{ blob: Blob; mimeType: string; ext: string }> {
  if (typeof document === 'undefined' || !file.type.startsWith('image/')) {
    return { blob: file, mimeType: file.type || 'image/png', ext: 'png' };
  }
  if (file.type === 'image/svg+xml') {
    return { blob: file, mimeType: 'image/svg+xml', ext: 'svg' };
  }

  const bitmapUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Không đọc được dữ liệu hình ảnh.'));
      el.src = bitmapUrl;
    });

    let width = img.naturalWidth || img.width;
    let height = img.naturalHeight || img.height;
    if (width > maxDimension || height > maxDimension) {
      const ratio = Math.min(maxDimension / width, maxDimension / height);
      width = Math.round(width * ratio);
      height = Math.round(height * ratio);
    }

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      return { blob: file, mimeType: file.type, ext: 'png' };
    }
    ctx.drawImage(img, 0, 0, width, height);

    const compressed = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob((b) => resolve(b), 'image/webp', quality)
    );
    if (compressed && compressed.size < file.size) {
      return { blob: compressed, mimeType: 'image/webp', ext: 'webp' };
    }
    return { blob: file, mimeType: file.type || 'image/png', ext: 'png' };
  } finally {
    URL.revokeObjectURL(bitmapUrl);
  }
}

export async function uploadBlobToSupabaseStorage(
  supabase: SupabaseClient,
  userId: string,
  domainId: string,
  blob: Blob,
  ext: string,
  mimeType: string
): Promise<string> {
  const ym = new Date().toISOString().slice(0, 7);
  const path = `${userId}/${domainId}/${ym}/${randomMediaId()}.${ext}`;
  const { error } = await supabase.storage.from(MEDIA_BUCKET).upload(path, blob, {
    contentType: mimeType,
    upsert: false,
  });
  if (error) {
    throw error;
  }
  const { data } = supabase.storage.from(MEDIA_BUCKET).getPublicUrl(path);
  return data.publicUrl;
}

/**
 * Dual-mode image storage:
 * - If authenticated & online: uploads compressed WebP directly to Supabase Storage.
 * - If offline or local-only mode (or bucket not yet created): stores Blob in IndexedDB
 *   and returns clean `local-media://<mediaId>` URI so Ctrl+V always works 100% offline.
 */
export async function storeEditorImage(params: {
  file: File | Blob;
  domainId: string;
  supabase: SupabaseClient | null;
  userId: string | null;
}): Promise<{ markdownUri: string; isCloud: boolean }> {
  const { blob, mimeType, ext } = await compressImageToWebP(params.file);
  const mediaId = randomMediaId();

  if (params.supabase && params.userId && navigator.onLine) {
    try {
      const publicUrl = await uploadBlobToSupabaseStorage(
        params.supabase,
        params.userId,
        params.domainId,
        blob,
        ext,
        mimeType
      );
      return { markdownUri: publicUrl, isCloud: true };
    } catch {
      // Graceful fallback to offline IndexedDB media store
    }
  }

  await saveLocalMediaBlob({
    mediaId,
    domainId: params.domainId,
    mimeType,
    fileName: `${mediaId}.${ext}`,
    blob,
    createdAt: new Date().toISOString(),
  });

  const objUrl = URL.createObjectURL(blob);
  objectUrlCache.set(mediaId, objUrl);

  return {
    markdownUri: `${LOCAL_MEDIA_PREFIX}${mediaId}`,
    isCloud: false,
  };
}

export function isLocalMediaUri(src?: string): boolean {
  return Boolean(src && src.startsWith(LOCAL_MEDIA_PREFIX));
}

export async function resolveLocalMediaUri(src: string): Promise<string | null> {
  if (!src.startsWith(LOCAL_MEDIA_PREFIX)) return src;
  const mediaId = src.slice(LOCAL_MEDIA_PREFIX.length).trim();
  if (!mediaId) return null;

  const cached = objectUrlCache.get(mediaId);
  if (cached) return cached;

  const record = await getLocalMediaBlob(mediaId);
  if (!record) return null;
  if (record.remoteUrl) return record.remoteUrl;

  const objUrl = URL.createObjectURL(record.blob);
  objectUrlCache.set(mediaId, objUrl);
  return objUrl;
}

/**
 * Promotes any `local-media://<id>` links inside Markdown text to Supabase Storage URLs
 * automatically during Cloud Sync when user signs in or regains connectivity.
 */
export async function promoteLocalMediaLinksInMarkdown(
  markdown: string,
  supabase: SupabaseClient,
  userId: string,
  domainId: string
): Promise<string> {
  if (!markdown || !markdown.includes(LOCAL_MEDIA_PREFIX)) {
    return markdown;
  }

  const regex = /local-media:\/\/([a-z0-9-]+)/gi;
  const matches = Array.from(markdown.matchAll(regex));
  if (matches.length === 0) return markdown;

  let updated = markdown;
  for (const match of matches) {
    const fullUri = match[0];
    const mediaId = match[1];
    const record = await getLocalMediaBlob(mediaId);
    if (!record) continue;

    if (record.remoteUrl) {
      updated = updated.split(fullUri).join(record.remoteUrl);
      continue;
    }

    try {
      const ext = record.mimeType.includes('webp')
        ? 'webp'
        : record.mimeType.includes('svg')
          ? 'svg'
          : 'png';
      const remoteUrl = await uploadBlobToSupabaseStorage(
        supabase,
        userId,
        domainId,
        record.blob,
        ext,
        record.mimeType
      );
      await saveLocalMediaBlob({ ...record, remoteUrl });
      updated = updated.split(fullUri).join(remoteUrl);
    } catch {
      // Keep local-media:// intact if bucket isn't initialized yet; will retry next sync
    }
  }

  return updated;
}
