import { AppDataState } from '../types';
import { normalizeAppState } from './storage';

const LAN_WORKSPACE_ENDPOINT = './api/workspace';

function isStaticHostedOrigin(): boolean {
  if (typeof window === 'undefined') return true;
  const { protocol, hostname } = window.location;
  if (protocol === 'file:') return true;
  const host = hostname.toLowerCase();
  return (
    host.endsWith('.github.io') ||
    host.endsWith('.netlify.app') ||
    host.endsWith('.vercel.app') ||
    host.endsWith('.pages.dev') ||
    host.endsWith('.surge.sh') ||
    host.endsWith('.web.app') ||
    host.endsWith('.firebaseapp.com')
  );
}

export interface LanFetchResult {
  available: boolean;
  data: AppDataState | null;
}

export interface LanPushResult {
  ok: boolean;
  newerRemote?: AppDataState;
}

export async function fetchLanWorkspace(): Promise<LanFetchResult> {
  if (isStaticHostedOrigin()) {
    return { available: false, data: null };
  }
  try {
    const res = await fetch(LAN_WORKSPACE_ENDPOINT, {
      method: 'GET',
      cache: 'no-store',
      headers: { Accept: 'application/json' },
    });
    const contentType = res.headers.get('content-type') ?? '';
    if (!res.ok || !contentType.includes('application/json')) {
      return { available: false, data: null };
    }
    const payload = (await res.json()) as {
      empty?: boolean;
      data?: Partial<AppDataState>;
    };
    if (payload.empty || !payload.data) {
      return { available: true, data: null };
    }
    return {
      available: true,
      data: normalizeAppState(payload.data),
    };
  } catch {
    return { available: false, data: null };
  }
}

export async function pushLanWorkspace(
  state: AppDataState,
  force = false
): Promise<LanPushResult> {
  if (isStaticHostedOrigin()) {
    return { ok: false };
  }
  try {
    const res = await fetch(LAN_WORKSPACE_ENDPOINT, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({ state, force }),
    });
    const contentType = res.headers.get('content-type') ?? '';
    if (!res.ok || !contentType.includes('application/json')) {
      return { ok: false };
    }
    const payload = (await res.json()) as {
      ok?: boolean;
      skipped?: boolean;
      data?: Partial<AppDataState>;
    };
    if (payload.skipped && payload.data) {
      return {
        ok: true,
        newerRemote: normalizeAppState(payload.data),
      };
    }
    return { ok: Boolean(payload.ok) };
  } catch {
    return { ok: false };
  }
}
