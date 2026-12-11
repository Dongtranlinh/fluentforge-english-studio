import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { SupabaseClient, User } from '@supabase/supabase-js';
import {
  consumeSupabaseShareHash,
  getPublicAppUrl,
  getSupabaseClient,
  getSupabaseConfig,
} from '../lib/supabase';

export type DomainId = 'english' | 'valuation';

export interface PlatformSettings {
  studioTitle: string;
  theme: 'light' | 'dark';
  personalName: string;
  geminiApiKey: string;
  customSupabaseUrl: string;
  customSupabaseAnonKey: string;
}

export interface DomainSyncSummary {
  domainId: DomainId;
  mode: 'local' | 'cloud';
  isSyncing: boolean;
  lastSyncedAt: string | null;
  pendingOutboxCount?: number;
  error: string | null;
}

interface PlatformContextValue {
  activeDomain: DomainId;
  setActiveDomain: (domain: DomainId) => void;
  platformSettings: PlatformSettings;
  updatePlatformSettings: (patch: Partial<PlatformSettings>) => void;
  toggleTheme: () => void;
  supabase: SupabaseClient | null;
  isSupabaseConfigured: boolean;
  user: User | null;
  signInWithEmail: (email: string, password: string) => Promise<void>;
  signUpWithEmail: (email: string, password: string) => Promise<string>;
  signOut: () => Promise<void>;
  domainSyncMap: Partial<Record<DomainId, DomainSyncSummary>>;
  reportDomainSync: (summary: DomainSyncSummary) => void;
  globalModal: 'none' | 'settings' | 'auth';
  setGlobalModal: (modal: 'none' | 'settings' | 'auth') => void;
}

const PLATFORM_SETTINGS_KEY = 'pls_platform_settings_v1';
const ACTIVE_DOMAIN_KEY = 'pls_active_domain_v1';
const LEGACY_ENGLISH_KEY = 'fluentforge_english_studio_v1';

function readInitialActiveDomain(): DomainId {
  try {
    const saved = localStorage.getItem(ACTIVE_DOMAIN_KEY);
    if (saved === 'valuation' || saved === 'english') {
      return saved;
    }
  } catch {
    // ignore storage access issues
  }
  return 'english';
}

function hydrateInitialPlatformSettings(): PlatformSettings {
  const defaults: PlatformSettings = {
    studioTitle: 'Fateleanring',
    theme: 'light',
    personalName: 'Cá nhân',
    geminiApiKey: '',
    customSupabaseUrl: '',
    customSupabaseAnonKey: '',
  };

  let merged = { ...defaults };

  // 1. Migrate seamlessly from existing English workspace settings if present
  try {
    const legacyRaw = localStorage.getItem(LEGACY_ENGLISH_KEY);
    if (legacyRaw) {
      const legacyParsed = JSON.parse(legacyRaw) as {
        settings?: Partial<PlatformSettings>;
      };
      if (legacyParsed?.settings) {
        const s = legacyParsed.settings;
        merged = {
          ...merged,
          theme: s.theme === 'dark' ? 'dark' : 'light',
          personalName: s.personalName?.trim() || merged.personalName,
          geminiApiKey: typeof s.geminiApiKey === 'string' ? s.geminiApiKey : '',
          customSupabaseUrl: typeof s.customSupabaseUrl === 'string' ? s.customSupabaseUrl : '',
          customSupabaseAnonKey:
            typeof s.customSupabaseAnonKey === 'string' ? s.customSupabaseAnonKey : '',
        };
      }
    }
  } catch {
    // ignore malformed legacy JSON
  }

  // 2. Overlay dedicated Platform settings if already saved
  try {
    const raw = localStorage.getItem(PLATFORM_SETTINGS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PlatformSettings>;
      const savedTitle = parsed.studioTitle?.trim();
      merged = {
        studioTitle:
          savedTitle && savedTitle !== 'Personal Studio' ? savedTitle : merged.studioTitle,
        theme: parsed.theme === 'dark' ? 'dark' : parsed.theme === 'light' ? 'light' : merged.theme,
        personalName: parsed.personalName?.trim() || merged.personalName,
        geminiApiKey:
          typeof parsed.geminiApiKey === 'string' ? parsed.geminiApiKey : merged.geminiApiKey,
        customSupabaseUrl:
          typeof parsed.customSupabaseUrl === 'string'
            ? parsed.customSupabaseUrl
            : merged.customSupabaseUrl,
        customSupabaseAnonKey:
          typeof parsed.customSupabaseAnonKey === 'string'
            ? parsed.customSupabaseAnonKey
            : merged.customSupabaseAnonKey,
      };
    }
  } catch {
    // ignore malformed settings
  }

  // 3. Apply shared #sb= hash link if present
  const sharedHash = consumeSupabaseShareHash();
  if (sharedHash) {
    merged.customSupabaseUrl = sharedHash.url;
    merged.customSupabaseAnonKey = sharedHash.anonKey;
  }

  return merged;
}

const PlatformContext = createContext<PlatformContextValue | null>(null);

export const PlatformProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [activeDomain, setActiveDomainState] = useState<DomainId>(readInitialActiveDomain);
  const [platformSettings, setPlatformSettings] = useState<PlatformSettings>(
    hydrateInitialPlatformSettings
  );
  const [user, setUser] = useState<User | null>(null);
  const [domainSyncMap, setDomainSyncMap] = useState<Partial<Record<DomainId, DomainSyncSummary>>>(
    {}
  );
  const [globalModal, setGlobalModal] = useState<'none' | 'settings' | 'auth'>('none');

  const setActiveDomain = useCallback((domain: DomainId) => {
    setActiveDomainState(domain);
    try {
      localStorage.setItem(ACTIVE_DOMAIN_KEY, domain);
    } catch {
      // ignore
    }
  }, []);

  // Apply theme & active domain attribute to root HTML element for scoped CSS design tokens
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', platformSettings.theme);
  }, [platformSettings.theme]);

  useEffect(() => {
    document.documentElement.setAttribute('data-domain', activeDomain);
  }, [activeDomain]);

  // Persist platform settings
  useEffect(() => {
    try {
      localStorage.setItem(PLATFORM_SETTINGS_KEY, JSON.stringify(platformSettings));
    } catch {
      // ignore quota errors
    }
  }, [platformSettings]);

  // Global keyboard shortcuts: Alt+1 -> Tiếng Anh, Alt+2 -> Định giá
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.altKey && !e.ctrlKey && !e.metaKey && !e.shiftKey) {
        if (e.key === '1') {
          e.preventDefault();
          setActiveDomain('english');
        } else if (e.key === '2') {
          e.preventDefault();
          setActiveDomain('valuation');
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [setActiveDomain]);

  const supabaseConfig = useMemo(
    () =>
      getSupabaseConfig(
        platformSettings.customSupabaseUrl,
        platformSettings.customSupabaseAnonKey
      ),
    [platformSettings.customSupabaseUrl, platformSettings.customSupabaseAnonKey]
  );

  const supabase = useMemo(
    () =>
      getSupabaseClient(
        platformSettings.customSupabaseUrl,
        platformSettings.customSupabaseAnonKey
      ),
    [platformSettings.customSupabaseUrl, platformSettings.customSupabaseAnonKey]
  );

  useEffect(() => {
    if (!supabase) {
      setUser(null);
      return;
    }
    let mounted = true;
    supabase.auth.getSession().then(({ data }) => {
      if (mounted) {
        setUser(data.session?.user ?? null);
      }
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
    });
    return () => {
      mounted = false;
      sub.subscription.unsubscribe();
    };
  }, [supabase]);

  const updatePlatformSettings = useCallback((patch: Partial<PlatformSettings>) => {
    setPlatformSettings((prev) => ({ ...prev, ...patch }));
  }, []);

  const toggleTheme = useCallback(() => {
    setPlatformSettings((prev) => ({
      ...prev,
      theme: prev.theme === 'light' ? 'dark' : 'light',
    }));
  }, []);

  const signInWithEmail = useCallback(
    async (email: string, password: string) => {
      if (!supabase) throw new Error('Chưa cấu hình Supabase URL & Anon Key.');
      try {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
      } catch (err) {
        const msg = err instanceof Error ? err.message : '';
        if (/failed to fetch|load failed|networkerror/i.test(msg)) {
          await new Promise((resolve) => window.setTimeout(resolve, 400));
          const { error: retryErr } = await supabase.auth.signInWithPassword({ email, password });
          if (retryErr) throw retryErr;
          return;
        }
        throw err;
      }
    },
    [supabase]
  );

  const signUpWithEmail = useCallback(
    async (email: string, password: string) => {
      if (!supabase) throw new Error('Chưa cấu hình Supabase URL & Anon Key.');
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: { emailRedirectTo: getPublicAppUrl() },
      });
      if (error) throw error;
      if (data.session) {
        return 'Đăng ký và đăng nhập thành công!';
      }
      return 'Đăng ký thành công! Hãy kiểm tra email để xác nhận tài khoản trước khi đăng nhập.';
    },
    [supabase]
  );

  const signOut = useCallback(async () => {
    if (!supabase) return;
    await supabase.auth.signOut();
  }, [supabase]);

  const reportDomainSync = useCallback((summary: DomainSyncSummary) => {
    setDomainSyncMap((prev) => ({
      ...prev,
      [summary.domainId]: summary,
    }));
  }, []);

  const value = useMemo<PlatformContextValue>(
    () => ({
      activeDomain,
      setActiveDomain,
      platformSettings,
      updatePlatformSettings,
      toggleTheme,
      supabase,
      isSupabaseConfigured: supabaseConfig.isConfigured,
      user,
      signInWithEmail,
      signUpWithEmail,
      signOut,
      domainSyncMap,
      reportDomainSync,
      globalModal,
      setGlobalModal,
    }),
    [
      activeDomain,
      setActiveDomain,
      platformSettings,
      updatePlatformSettings,
      toggleTheme,
      supabase,
      supabaseConfig.isConfigured,
      user,
      signInWithEmail,
      signUpWithEmail,
      signOut,
      domainSyncMap,
      reportDomainSync,
      globalModal,
    ]
  );

  return <PlatformContext.Provider value={value}>{children}</PlatformContext.Provider>;
};

export function usePlatform(): PlatformContextValue {
  const ctx = useContext(PlatformContext);
  if (!ctx) {
    throw new Error('usePlatform must be used within PlatformProvider');
  }
  return ctx;
}
