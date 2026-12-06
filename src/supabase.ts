import { createClient } from '@supabase/supabase-js';

const DEFAULT_SUPABASE_URL = 'https://whnsvdacpoogcvdmshup.supabase.co';
const DEFAULT_SUPABASE_ANON_KEY = 'sb_publishable_URetDF1ADqQsi665KH6dKQ_NlVhq4BD';

function resolveValidSupabaseUrl(raw?: string): { url: string; fromEnv: boolean } {
  const trimmed = raw?.trim().replace(/\/+$/, '');
  if (!trimmed) return { url: DEFAULT_SUPABASE_URL, fromEnv: false };
  try {
    const parsed = new URL(trimmed);
    const host = parsed.hostname.toLowerCase();
    const isSupabaseHost =
      host.endsWith('.supabase.co') ||
      host.endsWith('.supabase.in') ||
      host.includes('supabase');
    if ((parsed.protocol === 'https:' || parsed.protocol === 'http:') && isSupabaseHost) {
      return { url: parsed.origin, fromEnv: true };
    }
  } catch {
    // Ignore malformed URL
  }
  return { url: DEFAULT_SUPABASE_URL, fromEnv: false };
}

function resolveValidSupabaseKey(raw?: string): { key: string; fromEnv: boolean } {
  const trimmed = raw?.trim();
  if (
    trimmed &&
    trimmed.length >= 20 &&
    (trimmed.startsWith('sb_publishable_') || trimmed.startsWith('eyJ'))
  ) {
    return { key: trimmed, fromEnv: true };
  }
  return { key: DEFAULT_SUPABASE_ANON_KEY, fromEnv: false };
}

const resolvedUrl = resolveValidSupabaseUrl(import.meta.env.VITE_SUPABASE_URL);
const resolvedKey = resolveValidSupabaseKey(import.meta.env.VITE_SUPABASE_ANON_KEY);

const supabaseUrl = resolvedUrl.url;
const supabaseAnonKey = resolvedKey.key;

export const SUPABASE_DIAGNOSTICS = {
  url: supabaseUrl,
  envUrlPresent: resolvedUrl.fromEnv,
  envKeyPresent: resolvedKey.fromEnv,
};

const resilientFetch: typeof fetch = async (input, init) => {
  const urlStr =
    typeof input === 'string'
      ? input
      : input instanceof URL
      ? input.toString()
      : input.url;

  try {
    return await fetch(input, init);
  } catch (directErr) {
    // Safari/iOS WebKit throws TypeError: "Load failed" when cross-origin requests to supabase.co are blocked.
    // Automatically fall back to the same-origin Express proxy route for Supabase endpoints.
    if (urlStr.startsWith(supabaseUrl)) {
      const relPath = urlStr.slice(supabaseUrl.length) || '/';
      const proxyUrl = `/api/supabase-proxy${relPath.startsWith('/') ? relPath : `/${relPath}`}`;
      try {
        const method = init?.method || (input instanceof Request ? input.method : 'GET');
        const body =
          init?.body !== undefined
            ? init.body
            : input instanceof Request && method !== 'GET' && method !== 'HEAD'
            ? await input.clone().arrayBuffer()
            : undefined;
        const proxyInit: RequestInit = {
          method,
          headers: init?.headers || (input instanceof Request ? input.headers : undefined),
          body,
          signal: init?.signal,
        };
        return await fetch(proxyUrl, proxyInit);
      } catch (proxyErr) {
        const directMsg = directErr instanceof Error ? `${directErr.name}: ${directErr.message}` : String(directErr);
        const proxyMsg = proxyErr instanceof Error ? `${proxyErr.name}: ${proxyErr.message}` : String(proxyErr);
        throw new Error(
          `Direct fetch failed (${directMsg}); same-origin proxy also failed (${proxyMsg}) [target=${supabaseUrl}${relPath}]`
        );
      }
    }
    throw directErr;
  }
};

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  global: {
    fetch: resilientFetch,
  },
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
  },
});

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface SupabaseErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
  };
}

export function handleSupabaseError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errMessage = error instanceof Error ? error.message : typeof error === 'object' && error !== null && 'message' in error ? String((error as any).message) : String(error);
  const errInfo: SupabaseErrorInfo = {
    error: errMessage,
    operationType,
    path,
    authInfo: {
      userId: null,
      email: null,
    },
  };
  console.error('Supabase Error: ', JSON.stringify(errInfo));
  throw new Error(errMessage);
}
