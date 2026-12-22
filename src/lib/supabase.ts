import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient, Session } from '@supabase/supabase-js';
import { AppState, Platform } from 'react-native';

const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL?.trim() || '';
const supabaseKey =
  process.env.EXPO_PUBLIC_SUPABASE_KEY?.trim() ||
  process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY?.trim() ||
  '';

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

/**
 * Completes a Supabase PKCE or implicit OAuth/recovery deep link URL
 * and establishes a persistent Supabase auth session.
 */
export async function createSessionFromUrl(url: string): Promise<{
  session: Session | null;
  isRecovery: boolean;
  error: string | null;
}> {
  const params = parseAuthParamsFromUrl(url);
  const errorDesc = params.error_description || params.error;
  if (errorDesc) {
    return { session: null, isRecovery: false, error: errorDesc };
  }

  const isRecovery = isRecoveryUrl(url);

  if (params.code) {
    const { data, error } = await supabase.auth.exchangeCodeForSession(
      params.code
    );
    if (error) {
      return { session: null, isRecovery, error: error.message };
    }
    return { session: data.session, isRecovery, error: null };
  }

  if (params.access_token && params.refresh_token) {
    const { data, error } = await supabase.auth.setSession({
      access_token: params.access_token,
      refresh_token: params.refresh_token,
    });
    if (error) {
      return { session: null, isRecovery, error: error.message };
    }
    return { session: data.session, isRecovery, error: null };
  }

  return { session: null, isRecovery, error: null };
}
