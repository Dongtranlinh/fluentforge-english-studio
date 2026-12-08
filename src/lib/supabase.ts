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

export function getSupabaseConfig(customUrl?: string, customAnonKey?: string): {
  url: string;
  anonKey: string;
  isConfigured: boolean;
  warning: string | null;
} {
  const envUrl = import.meta.env.VITE_SUPABASE_URL as string | undefined;
  const envKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

  const rawUrl = customUrl?.trim() || envUrl?.trim() || '';
  const { url, warning } = normalizeSupabaseUrl(rawUrl);
  const anonKey = (customAnonKey?.trim() || envKey?.trim() || '').replace(/\s+/g, '');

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
