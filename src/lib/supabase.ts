import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient, Session } from '@supabase/supabase-js';
import Constants from 'expo-constants';
import { AppState, Platform } from 'react-native';

const expoExtra = (Constants.expoConfig?.extra ?? {}) as {
  supabaseUrl?: string;
  supabaseKey?: string;
};

const supabaseUrl = (
  process.env.EXPO_PUBLIC_SUPABASE_URL ||
  expoExtra.supabaseUrl ||
  ''
).trim();
const supabaseKey = (
  process.env.EXPO_PUBLIC_SUPABASE_KEY ||
  process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ||
  expoExtra.supabaseKey ||
  ''
).trim();

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseKey);

export const supabase = createClient(
  supabaseUrl || 'https://placeholder.supabase.co',
  supabaseKey || 'placeholder-anon-key',
  {
    auth: {
      storage: Platform.OS !== 'web' ? AsyncStorage : undefined,
      autoRefreshToken: true,
      persistSession: true,
      detectSessionInUrl: false,
      flowType: 'pkce',
    },
  }
);

if (Platform.OS !== 'web') {
  AppState.addEventListener('change', state => {
    if (state === 'active') {
      supabase.auth.startAutoRefresh();
    } else {
      supabase.auth.stopAutoRefresh();
    }
  });
}

function parseAuthParamsFromUrl(url: string): Record<string, string> {
  const result: Record<string, string> = {};

  const collect = (raw: string) => {
    if (!raw) return;
    const sp = new URLSearchParams(raw);
    sp.forEach((value, key) => {
      result[key] = value;
    });
  };

  try {
    const parsed = new URL(url);
    collect(parsed.search.replace(/^\?/, ''));
    collect(parsed.hash.replace(/^#/, ''));
  } catch {
    const hashIdx = url.indexOf('#');
    const queryIdx = url.indexOf('?');
    if (queryIdx !== -1) {
      const end = hashIdx > queryIdx ? hashIdx : url.length;
      collect(url.slice(queryIdx + 1, end));
    }
    if (hashIdx !== -1) {
      collect(url.slice(hashIdx + 1));
    }
  }

  return result;
}

export function isRecoveryUrl(url: string): boolean {
  const params = parseAuthParamsFromUrl(url);
  if (params.type === 'recovery') return true;
  return /(?:^|[:/])reset(?:[/?#]|$)/i.test(url);
}

export function isExplicitSignupConfirmationUrl(url: string): boolean {
  if (!url) return false;
  const params = parseAuthParamsFromUrl(url);
  return params.type === 'signup' || params.type === 'email';
}

export function hasAuthCredentialsInUrl(url: string): boolean {
  if (!url) return false;
  const params = parseAuthParamsFromUrl(url);
  return Boolean(
    params.code || (params.access_token && params.refresh_token)
  );
}

export function isEmailConfirmationUrl(url: string): boolean {
  if (!url || isRecoveryUrl(url)) return false;
  if (isExplicitSignupConfirmationUrl(url)) return true;
  return /(?:^|[:/])signin(?:[/?#]|$)/i.test(url);
}

const codeExchangeResults = new Map<
  string,
  Promise<{ session: Session | null; error: string | null }>
>();

const tokenHashVerifyResults = new Map<
  string,
  Promise<{ session: Session | null; error: string | null }>
>();

async function exchangeCodeOnce(
  code: string
): Promise<{ session: Session | null; error: string | null }> {
  const existing = codeExchangeResults.get(code);
  if (existing) {
    return existing;
  }

  const promise = supabase.auth
    .exchangeCodeForSession(code)
    .then(({ data, error }) => ({
      session: data.session ?? null,
      error: error?.message ?? null,
    }))
    .catch(err => ({
      session: null,
      error:
        err instanceof Error ? err.message : 'Failed to verify auth code.',
    }));

  codeExchangeResults.set(code, promise);
  return promise;
}

async function verifyTokenHashOnce(
  tokenHash: string,
  otpType: 'signup' | 'email' | 'recovery'
): Promise<{ session: Session | null; error: string | null }> {
  const cacheKey = `${otpType}:${tokenHash}`;
  const existing = tokenHashVerifyResults.get(cacheKey);
  if (existing) {
    return existing;
  }

  const promise = supabase.auth
    .verifyOtp({
      token_hash: tokenHash,
      type: otpType,
    })
    .then(({ data, error }) => ({
      session: data.session ?? null,
      error: error?.message ?? null,
    }))
    .catch(err => ({
      session: null,
      error:
        err instanceof Error ? err.message : 'Failed to verify email link.',
    }));

  tokenHashVerifyResults.set(cacheKey, promise);
  return promise;
}

export async function establishSessionFromParams(params: {
  code?: string;
  token_hash?: string;
  access_token?: string;
  refresh_token?: string;
  type?: string;
  error?: string;
  error_description?: string;
}): Promise<{
  session: Session | null;
  error: string | null;
}> {
  const errorDesc = params.error_description || params.error;
  if (errorDesc) {
    return { session: null, error: errorDesc };
  }

  if (params.code) {
    return exchangeCodeOnce(params.code);
  }

  if (params.token_hash) {
    const otpType =
      params.type === 'signup' ||
      params.type === 'email' ||
      params.type === 'recovery'
        ? params.type
        : 'recovery';
    return verifyTokenHashOnce(params.token_hash, otpType);
  }

  if (params.access_token && params.refresh_token) {
    const { data, error } = await supabase.auth.setSession({
      access_token: params.access_token,
      refresh_token: params.refresh_token,
    });
    if (error) {
      return { session: null, error: error.message };
    }
    return { session: data.session ?? null, error: null };
  }

  return { session: null, error: null };
}

/**
 * Completes a Supabase PKCE, token_hash, or implicit OAuth/recovery deep link URL
 * and establishes a persistent Supabase auth session.
 * Sign-up confirmation redirects to Sign-In verify any token_hash and leave the user
 * signed out so they land directly on the Sign-In screen after verification.
 */
export async function createSessionFromUrl(
  url: string,
  options?: { forceRecoveryIfAuthCode?: boolean }
): Promise<{
  session: Session | null;
  isRecovery: boolean;
  isEmailConfirmation: boolean;
  error: string | null;
}> {
  const params = parseAuthParamsFromUrl(url);
  const errorDesc = params.error_description || params.error;
  const explicitRecovery = isRecoveryUrl(url);
  const explicitSignup = isExplicitSignupConfirmationUrl(url);
  const recoverFallback =
    Boolean(options?.forceRecoveryIfAuthCode) &&
    !explicitSignup &&
    (hasAuthCredentialsInUrl(url) || Boolean(params.token_hash));
  const isRecovery = explicitRecovery || recoverFallback;
  const isEmailConfirmation = !isRecovery && isEmailConfirmationUrl(url);

  if (errorDesc) {
    return {
      session: null,
      isRecovery,
      isEmailConfirmation,
      error: errorDesc,
    };
  }

  if (isEmailConfirmation) {
    if (params.token_hash) {
      const otpType = params.type === 'email' ? 'email' : 'signup';
      const { error } = await verifyTokenHashOnce(params.token_hash, otpType);
      return {
        session: null,
        isRecovery: false,
        isEmailConfirmation: true,
        error,
      };
    }
    return {
      session: null,
      isRecovery: false,
      isEmailConfirmation: true,
      error: null,
    };
  }

  const { session, error } = await establishSessionFromParams(params);
  return {
    session,
    isRecovery,
    isEmailConfirmation: false,
    error,
  };
}
