import { createClient, SupabaseClient } from '@supabase/supabase-js';

let cachedClient: SupabaseClient | null = null;
let cachedKey = '';

export function getSupabaseConfig(customUrl?: string, customAnonKey?: string): {
  url: string;
  anonKey: string;
  isConfigured: boolean;
} {
  const envUrl = import.meta.env.VITE_SUPABASE_URL as string | undefined;
  const envKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

  const url = (customUrl?.trim() || envUrl?.trim() || '').replace(/\/$/, '');
  const anonKey = customAnonKey?.trim() || envKey?.trim() || '';

  const isPlaceholder =
    !url || !anonKey || url.includes('your-project-id') || anonKey.includes('your-supabase-anon-key');

  return {
    url,
    anonKey,
    isConfigured: !isPlaceholder,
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

  cachedClient = createClient(url, anonKey, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
    },
  });
  cachedKey = compositeKey;
  return cachedClient;
}
