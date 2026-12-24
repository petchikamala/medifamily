import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient, Session } from '@supabase/supabase-js';
import Constants from 'expo-constants';
import { AppState, Platform } from 'react-native';
import {
  classifyAuthDeepLink,
  hasAuthCredentialsInUrl,
  isEmailConfirmationUrl,
  isExplicitSignupConfirmationUrl,
  isRecoveryUrl,
} from '@/lib/authDeepLink';

export {
  hasAuthCredentialsInUrl,
  isEmailConfirmationUrl,
  isExplicitSignupConfirmationUrl,
  isRecoveryUrl,
};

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

const codeExchangeResults = new Map<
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
    const { data, error } = await supabase.auth.verifyOtp({
      token_hash: params.token_hash,
      type: otpType,
    });
    if (error) {
      return { session: null, error: error.message };
    }
    return { session: data.session ?? null, error: null };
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
 * Completes a Supabase PKCE or implicit OAuth/recovery deep link URL
 * and establishes a persistent Supabase auth session.
 * Sign-up confirmation redirects to Sign-In intentionally leave the user signed out
 * so they land directly on the Sign-In screen after verification.
 */
export async function createSessionFromUrl(
  url: string,
  options?: { forceRecoveryIfAuthCode?: boolean; oauthInProgress?: boolean }
): Promise<{
  session: Session | null;
  isRecovery: boolean;
  isEmailConfirmation: boolean;
  isExpiredOrUsed: boolean;
  error: string | null;
}> {
  const parsed = classifyAuthDeepLink(url, options);
  const isRecovery = parsed.kind === 'recovery';
  const isEmailConfirmation = parsed.kind === 'email_confirmation';

  if (parsed.error) {
    return {
      session: null,
      isRecovery,
      isEmailConfirmation,
      isExpiredOrUsed: parsed.isExpiredOrUsed,
      error: parsed.error,
    };
  }

  if (isEmailConfirmation) {
    return {
      session: null,
      isRecovery: false,
      isEmailConfirmation: true,
      isExpiredOrUsed: false,
      error: null,
    };
  }

  const { session, error } = await establishSessionFromParams(parsed.params);
  return {
    session,
    isRecovery,
    isEmailConfirmation: false,
    isExpiredOrUsed: parsed.isExpiredOrUsed,
    error,
  };
}
