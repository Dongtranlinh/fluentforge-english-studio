import { createClient, SupabaseClient } from '@supabase/supabase-js';

export const CANONICAL_WEB_URL = 'https://dongtranlinh.github.io/fluentforge-english-studio/';
export const DEFAULT_SUPABASE_URL = 'https://vencxcylcpddgylgtnta.supabase.co';
export const DEFAULT_SUPABASE_ANON_KEY = 'sb_publishable_o_t38RrWymGpf0xhBDI2-w_PO-kpsmc';

let cachedClient: SupabaseClient | null = null;
let cachedKey = '';

function cleanCredentialString(raw?: string): string {
  return (raw ?? '').trim().replace(/^["']+|["']+$/g, '').trim();
}

function isPlaceholderCredential(value: string): boolean {
  const lower = value.toLowerCase();
  return (
    !lower ||
    lower.includes('your-project-id') ||
    lower.includes('your-supabase-anon-key') ||
    lower === 'undefined' ||
    lower === 'null'
  );
}

export function isLocalOrLanHost(hostname: string): boolean {
  const host = hostname.toLowerCase();
  if (
    host === 'localhost' ||
    host === '127.0.0.1' ||
    host === '[::1]' ||
    host === '0.0.0.0' ||
    host.endsWith('.local')
  ) {
    return true;
  }
  if (/^192\.168\.\d+\.\d+$/.test(host) || /^10\.\d+\.\d+\.\d+$/.test(host)) {
    return true;
  }
  const match172 = host.match(/^172\.(\d+)\.\d+\.\d+$/);
  if (match172) {
    const second = Number(match172[1]);
    if (second >= 16 && second <= 31) return true;
  }
  return false;
}

/**
 * Returns the canonical public web URL usable on any device (laptop, phone, 4G).
 * When running on localhost or a local LAN IP, falls back to the GitHub Pages URL
 * so shared links and auth redirects never point to localhost.
 */
export function getPublicAppUrl(): string {
  if (typeof window === 'undefined') {
    return CANONICAL_WEB_URL;
  }
  const { protocol, hostname, origin, pathname } = window.location;
  if (protocol === 'file:' || isLocalOrLanHost(hostname)) {
    return CANONICAL_WEB_URL;
  }
  const normalizedPath = pathname.endsWith('/') ? pathname : `${pathname}/`;
  return `${origin}${normalizedPath}`;
}

export function normalizeSupabaseUrl(raw: string): { url: string; warning: string | null } {
  let trimmed = cleanCredentialString(raw);
  if (!trimmed) return { url: '', warning: null };

  // Handle pasted Supabase Dashboard URL like https://supabase.com/dashboard/project/<ref>/...
  const dashboardMatch = trimmed.match(/supabase\.com\/dashboard\/project\/([a-z0-9]+)/i);
  if (dashboardMatch?.[1]) {
    return {
      url: `https://${dashboardMatch[1]}.supabase.co`,
      warning: null,
    };
  }

  if (!/^https?:\/\//i.test(trimmed)) {
    trimmed = `https://${trimmed}`;
  }

  try {
    const parsed = new URL(trimmed);
    const hasExtraPath = parsed.pathname && parsed.pathname !== '/';
    if (parsed.hostname === 'supabase.com') {
      return {
        url: '',
        warning:
          'Bạn đang dán link trang chủ/dashboard Supabase. Hãy lấy Project URL trong Project Settings → Data API (dạng https://xxxx.supabase.co).',
      };
    }
    return {
      url: parsed.origin,
      warning: hasExtraPath
        ? `Đã tự động rút gọn về Project URL gốc: ${parsed.origin}`
        : null,
    };
  } catch {
    return {
      url: '',
      warning: 'Project URL chưa hợp lệ. Định dạng đúng: https://xxxx.supabase.co',
    };
  }
}

export function isUsingCustomSupabaseConfig(customUrl?: string, customAnonKey?: string): boolean {
  const cleanUrl = cleanCredentialString(customUrl);
  const cleanKey = cleanCredentialString(customAnonKey).replace(/\s+/g, '');
  const hasMeaningfulCustomUrl =
    Boolean(cleanUrl) && !isPlaceholderCredential(cleanUrl) && cleanUrl !== DEFAULT_SUPABASE_URL;
  const hasMeaningfulCustomKey =
    Boolean(cleanKey) && !isPlaceholderCredential(cleanKey) && cleanKey !== DEFAULT_SUPABASE_ANON_KEY;
  return hasMeaningfulCustomUrl || hasMeaningfulCustomKey;
}

export function getSupabaseConfig(customUrl?: string, customAnonKey?: string): {
  url: string;
  anonKey: string;
  isConfigured: boolean;
  isUsingCustom: boolean;
  warning: string | null;
} {
  const envUrlRaw = cleanCredentialString(import.meta.env.VITE_SUPABASE_URL as string | undefined);
  const envKeyRaw = cleanCredentialString(
    import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined
  ).replace(/\s+/g, '');

  const cleanCustomUrl = cleanCredentialString(customUrl);
  const cleanCustomKey = cleanCredentialString(customAnonKey).replace(/\s+/g, '');

  const effectiveEnvUrl = isPlaceholderCredential(envUrlRaw) ? '' : envUrlRaw;
  const effectiveEnvKey = isPlaceholderCredential(envKeyRaw) ? '' : envKeyRaw;
  const effectiveCustomUrl = isPlaceholderCredential(cleanCustomUrl) ? '' : cleanCustomUrl;
  const effectiveCustomKey = isPlaceholderCredential(cleanCustomKey) ? '' : cleanCustomKey;

  let warning: string | null = null;
  let resolvedUrl = '';

  if (effectiveCustomUrl) {
    const normalizedCustom = normalizeSupabaseUrl(effectiveCustomUrl);
    warning = normalizedCustom.warning;
    resolvedUrl = normalizedCustom.url;
  }

  if (!resolvedUrl) {
    const fallbackRaw = effectiveEnvUrl || DEFAULT_SUPABASE_URL;
    const normalizedFallback = normalizeSupabaseUrl(fallbackRaw);
    resolvedUrl = normalizedFallback.url || DEFAULT_SUPABASE_URL;
    if (!warning) {
      warning = normalizedFallback.warning;
    }
  }

  const anonKey = effectiveCustomKey || effectiveEnvKey || DEFAULT_SUPABASE_ANON_KEY;
  const isConfigured = Boolean(resolvedUrl && anonKey);

  return {
    url: resolvedUrl,
    anonKey,
    isConfigured,
    isUsingCustom: isUsingCustomSupabaseConfig(customUrl, customAnonKey),
    warning,
  };
}

export function getSupabaseClient(customUrl?: string, customAnonKey?: string): SupabaseClient | null {
  const { url, anonKey, isConfigured } = getSupabaseConfig(customUrl, customAnonKey);
  if (!isConfigured) {
    return null;
  }

  const compositeKey = `${url}::${anonKey}`;
  if (cachedClient && cachedKey === compositeKey) {
    return cachedClient;
  }

  try {
    cachedClient = createClient(url, anonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
      },
    });
    cachedKey = compositeKey;
    return cachedClient;
  } catch {
    return null;
  }
}

export interface SupabaseConnectionCheck {
  ok: boolean;
  status?: number;
  message: string;
  errorType?: 'network' | 'auth' | 'config';
  defaultAlsoOk?: boolean;
}

export async function testSupabaseConnection(
  url: string,
  anonKey: string
): Promise<SupabaseConnectionCheck> {
  if (!url || !anonKey) {
    return {
      ok: false,
      errorType: 'config',
      message: 'Thiếu Supabase Project URL hoặc Anon Key.',
    };
  }

  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), 8000);
  try {
    const res = await fetch(`${url.replace(/\/+$/, '')}/auth/v1/settings`, {
      method: 'GET',
      headers: {
        apikey: anonKey,
        Accept: 'application/json',
      },
      cache: 'no-store',
      signal: controller.signal,
    });
    if (res.ok) {
      return {
        ok: true,
        status: res.status,
        message: 'Kết nối máy chủ Cloud bình thường (HTTP 200).',
      };
    }
    if (res.status === 401 || res.status === 403) {
      return {
        ok: false,
        status: res.status,
        errorType: 'auth',
        message: `Máy chủ phản hồi HTTP ${res.status} (Anon/Publishable Key không khớp).`,
      };
    }
    return {
      ok: false,
      status: res.status,
      errorType: 'config',
      message: `Máy chủ phản hồi mã lỗi HTTP ${res.status}.`,
    };
  } catch (err) {
    const isTimeout = err instanceof DOMException && err.name === 'AbortError';
    return {
      ok: false,
      errorType: 'network',
      message: isTimeout
        ? `Hết thời gian kết nối tới ${url.replace(/^https?:\/\//, '')} (timeout 8s).`
        : `Trình duyệt không kết nối được tới ${url.replace(/^https?:\/\//, '')} (bị chặn mạng, DNS, VPN/WARP hoặc extension).`,
    };
  } finally {
    window.clearTimeout(timeoutId);
  }
}

export async function diagnoseSupabaseConnectivity(
  customUrl?: string,
  customAnonKey?: string
): Promise<SupabaseConnectionCheck> {
  const active = getSupabaseConfig(customUrl, customAnonKey);
  const result = await testSupabaseConnection(active.url, active.anonKey);
  if (!result.ok && active.isUsingCustom) {
    const defaultCheck = await testSupabaseConnection(DEFAULT_SUPABASE_URL, DEFAULT_SUPABASE_ANON_KEY);
    return {
      ...result,
      defaultAlsoOk: defaultCheck.ok,
    };
  }
  return result;
}

export function encodeSupabaseShareHash(url: string, anonKey: string): string {
  const payload = JSON.stringify({ u: url.trim(), k: anonKey.trim() });
  const bytes = new TextEncoder().encode(payload);
  let binary = '';
  bytes.forEach((b) => {
    binary += String.fromCharCode(b);
  });
  const base64 = btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  return `#sb=${base64}`;
}

export function consumeSupabaseShareHash(): { url: string; anonKey: string } | null {
  try {
    const hash = window.location.hash || '';
    if (!hash.startsWith('#sb=')) return null;
    const rawToken = hash.slice(4).trim();
    if (!rawToken) return null;

    const padded = rawToken.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((rawToken.length + 3) % 4);
    const binary = atob(padded);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) {
      bytes[i] = binary.charCodeAt(i);
    }
    const decoded = JSON.parse(new TextDecoder().decode(bytes)) as { u?: string; k?: string };

    const cleanUrl = `${window.location.pathname}${window.location.search}`;
    window.history.replaceState(null, '', cleanUrl);

    if (!decoded.u || !decoded.k) return null;
    const { url } = normalizeSupabaseUrl(decoded.u);
    const anonKey = cleanCredentialString(decoded.k).replace(/\s+/g, '');
    if (!url || !anonKey || isPlaceholderCredential(url) || isPlaceholderCredential(anonKey)) {
      return null;
    }

    // If the shared link points to the built-in default project, clear any stale custom override
    if (url === DEFAULT_SUPABASE_URL && anonKey === DEFAULT_SUPABASE_ANON_KEY) {
      return { url: '', anonKey: '' };
    }

    return { url, anonKey };
  } catch {
    return null;
  }
}
