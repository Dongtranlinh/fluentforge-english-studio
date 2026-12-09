import { createClient, SupabaseClient } from '@supabase/supabase-js';

let cachedClient: SupabaseClient | null = null;
let cachedKey = '';

export function normalizeSupabaseUrl(raw: string): { url: string; warning: string | null } {
  let trimmed = raw.trim();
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

const DEFAULT_SUPABASE_URL = 'https://vencxcylcpddgylgtnta.supabase.co';
const DEFAULT_SUPABASE_ANON_KEY = 'sb_publishable_o_t38RrWymGpf0xhBDI2-w_PO-kpsmc';

export function getSupabaseConfig(customUrl?: string, customAnonKey?: string): {
  url: string;
  anonKey: string;
  isConfigured: boolean;
  warning: string | null;
} {
  const envUrl = import.meta.env.VITE_SUPABASE_URL as string | undefined;
  const envKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

  const rawUrl = customUrl?.trim() || envUrl?.trim() || DEFAULT_SUPABASE_URL;
  const { url, warning } = normalizeSupabaseUrl(rawUrl);
  const anonKey = (
    customAnonKey?.trim() ||
    envKey?.trim() ||
    DEFAULT_SUPABASE_ANON_KEY
  ).replace(/\s+/g, '');

  const isPlaceholder =
    !url || !anonKey || url.includes('your-project-id') || anonKey.includes('your-supabase-anon-key');

  return {
    url,
    anonKey,
    isConfigured: !isPlaceholder,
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
    if (!decoded.u || !decoded.k) return null;

    const cleanUrl = `${window.location.pathname}${window.location.search}`;
    window.history.replaceState(null, '', cleanUrl);
    return { url: decoded.u, anonKey: decoded.k };
  } catch {
    return null;
  }
}
