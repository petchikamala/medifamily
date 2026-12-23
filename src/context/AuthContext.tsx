import AsyncStorage from '@react-native-async-storage/async-storage';
import { Session, User as SupabaseUser } from '@supabase/supabase-js';
import * as Linking from 'expo-linking';
import * as WebBrowser from 'expo-web-browser';
import {
  createContext,
  ReactNode,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';
import { AppState } from 'react-native';
import {
  createSessionFromUrl,
  establishSessionFromParams,
  hasAuthCredentialsInUrl,
  isEmailConfirmationUrl,
  isExplicitSignupConfirmationUrl,
  isRecoveryUrl,
  isSupabaseConfigured,
  supabase,
} from '@/lib/supabase';
import { UserProfile } from '@/types';

WebBrowser.maybeCompleteAuthSession();

const PROFILE_KEY_PREFIX = '@medifamily_profile_';
const TOUR_DONE_KEY_PREFIX = '@medifamily_tour_done_';
const PENDING_RECOVERY_AT_KEY = '@medifamily_pending_recovery_at';
const PENDING_RECOVERY_TTL_MS = 30 * 60 * 1000;

async function markPendingPasswordReset() {
  await AsyncStorage.setItem(PENDING_RECOVERY_AT_KEY, String(Date.now())).catch(
    () => {}
  );
}

async function clearPendingPasswordReset() {
  await AsyncStorage.removeItem(PENDING_RECOVERY_AT_KEY).catch(() => {});
}

async function hasRecentPendingPasswordReset(): Promise<boolean> {
  const raw = await AsyncStorage.getItem(PENDING_RECOVERY_AT_KEY).catch(
    () => null
  );
  if (!raw) return false;
  const ts = Number(raw);
  if (!Number.isFinite(ts) || Date.now() - ts > PENDING_RECOVERY_TTL_MS) {
    await clearPendingPasswordReset();
    return false;
  }
  return true;
}

export interface AuthActionResult {
  error: string | null;
  needsEmailConfirmation?: boolean;
  cancelled?: boolean;
  rateLimited?: boolean;
  emailNotConfirmed?: boolean;
  userAlreadyExists?: boolean;
}

export interface EmailConfirmationNotice {
  confirmed: boolean;
  error?: string;
}

interface AuthContextType {
  user: UserProfile;
  isAuthenticated: boolean;
  isNewUser: boolean;
  isLoading: boolean;
  isPasswordRecovery: boolean;
  recoveryLinkError: string | null;
  clearRecoveryLinkError: () => void;
  ensureRecoverySessionFromParams: (params: {
    url?: string | null;
    code?: string;
    token_hash?: string;
    access_token?: string;
    refresh_token?: string;
    type?: string;
    error?: string;
    error_description?: string;
  }) => Promise<{ hasSession: boolean; error: string | null }>;
  emailConfirmationNotice: EmailConfirmationNotice | null;
  clearEmailConfirmationNotice: () => void;
  signIn: (email: string, password: string) => Promise<AuthActionResult>;
  signUp: (
    name: string,
    email: string,
    password: string,
    vitals?: Partial<UserProfile>
  ) => Promise<AuthActionResult>;
  resendConfirmationEmail: (email: string) => Promise<AuthActionResult>;
  verifySignupOtp: (email: string, token: string) => Promise<AuthActionResult>;
  signInWithGoogle: () => Promise<AuthActionResult>;
  sendPasswordReset: (email: string) => Promise<AuthActionResult>;
  verifyRecoveryOtpAndUpdatePassword: (
    email: string,
    token: string,
    newPassword: string
  ) => Promise<AuthActionResult>;
  updatePassword: (newPassword: string) => Promise<AuthActionResult>;
  cancelPasswordRecovery: () => Promise<void>;
  signOut: () => Promise<void>;
  updateProfile: (profileData: Partial<UserProfile>) => Promise<void>;
  toggleReminders: () => Promise<boolean>;
  completeTour: () => Promise<void>;
}

const DEFAULT_USER: UserProfile = {
  name: '',
  email: '',
  phone: '',
  photo: undefined,
  remindersEnabled: true,
  age: '',
  height: '',
  weight: '',
  bloodGroup: '',
  existingDiseases: '',
};

const AuthContext = createContext<AuthContextType>({
  user: DEFAULT_USER,
  isAuthenticated: false,
  isNewUser: false,
  isLoading: true,
  isPasswordRecovery: false,
  recoveryLinkError: null,
  clearRecoveryLinkError: () => {},
  ensureRecoverySessionFromParams: async () => ({
    hasSession: false,
    error: null,
  }),
  emailConfirmationNotice: null,
  clearEmailConfirmationNotice: () => {},
  signIn: async () => ({ error: null }),
  signUp: async () => ({ error: null }),
  resendConfirmationEmail: async () => ({ error: null }),
  verifySignupOtp: async () => ({ error: null }),
  signInWithGoogle: async () => ({ error: null }),
  sendPasswordReset: async () => ({ error: null }),
  verifyRecoveryOtpAndUpdatePassword: async () => ({ error: null }),
  updatePassword: async () => ({ error: null }),
  cancelPasswordRecovery: async () => {},
  signOut: async () => {},
  updateProfile: async () => {},
  toggleReminders: async () => true,
  completeTour: async () => {},
});

function formatSupabaseAuthError(err: {
  message?: string;
  code?: string;
  status?: number;
}): AuthActionResult {
  const code = (err.code || '').toLowerCase();
  const msg = err.message || 'Authentication failed. Please try again.';
  const lowerMsg = msg.toLowerCase();

  if (
    code === 'over_email_send_rate_limit' ||
    err.status === 429 ||
    lowerMsg.includes('rate limit')
  ) {
    return {
      error:
        'Email rate limit exceeded (Supabase default email service allows max 2 emails/hour). Wait before retrying, or set up Custom SMTP / disable Confirm email in Supabase Auth while testing.',
      rateLimited: true,
    };
  }

  if (code === 'email_not_confirmed' || lowerMsg.includes('email not confirmed')) {
    return {
      error:
        'Your email address is not verified yet. Open the confirmation link sent to your inbox, or tap Resend below.',
      emailNotConfirmed: true,
    };
  }

  if (
    code === 'user_already_exists' ||
    lowerMsg.includes('already registered') ||
    lowerMsg.includes('already exists')
  ) {
    return {
      error:
        'An account with this email already exists. Please sign in or reset your password.',
      userAlreadyExists: true,
    };
  }

  if (
    code === 'invalid_credentials' ||
    lowerMsg.includes('invalid login credentials')
  ) {
    return {
      error: 'Incorrect email or password. Please check and try again.',
    };
  }

  if (
    code === 'otp_expired' ||
    lowerMsg.includes('token has expired') ||
    lowerMsg.includes('otp expired') ||
    lowerMsg.includes('email link is invalid')
  ) {
    return {
      error:
        'That verification code or link has expired or was already used. Tap Resend for a fresh one.',
    };
  }

  return { error: msg };
}

function buildProfileFromSupabaseUser(
  authUser: SupabaseUser,
  stored?: Partial<UserProfile> | null
): UserProfile {
  const email = (authUser.email || stored?.email || '').trim();
  const metaName =
    (typeof authUser.user_metadata?.full_name === 'string' &&
      authUser.user_metadata.full_name) ||
    (typeof authUser.user_metadata?.name === 'string' &&
      authUser.user_metadata.name) ||
    '';
  const fallbackName = email.includes('@') ? email.split('@')[0] : 'User';
  const metaAvatar =
    (typeof authUser.user_metadata?.avatar_url === 'string' &&
      authUser.user_metadata.avatar_url) ||
    (typeof authUser.user_metadata?.picture === 'string' &&
      authUser.user_metadata.picture) ||
    undefined;

  return {
    name: (stored?.name || metaName || fallbackName).trim(),
    email,
    phone: (stored?.phone || '').trim(),
    photo: stored?.photo ?? metaAvatar,
    remindersEnabled: stored?.remindersEnabled ?? true,
    age: (stored?.age || '').trim(),
    height: (stored?.height || '').trim(),
    weight: (stored?.weight || '').trim(),
    bloodGroup: (stored?.bloodGroup || '').trim(),
    existingDiseases: (stored?.existingDiseases || '').trim(),
  };
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<UserProfile>(DEFAULT_USER);
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);
  const [isNewUser, setIsNewUser] = useState<boolean>(false);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isPasswordRecovery, setIsPasswordRecovery] = useState<boolean>(false);
  const [recoveryLinkError, setRecoveryLinkError] = useState<string | null>(
    null
  );
  const [emailConfirmationNotice, setEmailConfirmationNotice] =
    useState<EmailConfirmationNotice | null>(null);
  const activeUserIdRef = useRef<string | null>(null);
  const pendingRecoveryRef = useRef<boolean>(false);
  const pendingResetMemoryRef = useRef<boolean>(false);
  const lastProcessedUrlRef = useRef<string | null>(null);
  const mountedRef = useRef<boolean>(true);
  const liveLinkingUrl = Linking.useLinkingURL();

  const clearRecoveryLinkError = useCallback(() => {
    setRecoveryLinkError(null);
  }, []);

  const clearEmailConfirmationNotice = useCallback(() => {
    setEmailConfirmationNotice(null);
  }, []);

  const hydrateSessionUser = useCallback(async (session: Session | null) => {
    if (!session?.user) {
      activeUserIdRef.current = null;
      setUser(DEFAULT_USER);
      setIsAuthenticated(false);
      setIsNewUser(false);
      return;
    }

    const authUser = session.user;
    activeUserIdRef.current = authUser.id;

    try {
      const [rawProfile, rawTourDone] = await Promise.all([
        AsyncStorage.getItem(`${PROFILE_KEY_PREFIX}${authUser.id}`),
        AsyncStorage.getItem(`${TOUR_DONE_KEY_PREFIX}${authUser.id}`),
      ]);

      const parsedProfile = rawProfile
        ? (JSON.parse(rawProfile) as Partial<UserProfile>)
        : null;
      const merged = buildProfileFromSupabaseUser(authUser, parsedProfile);
      setUser(merged);
      setIsAuthenticated(true);

      // Show tour for freshly signed-up accounts unless already completed
      setIsNewUser(rawTourDone === 'false');
    } catch (e) {
      console.error('Failed to hydrate user profile', e);
      setUser(buildProfileFromSupabaseUser(authUser));
      setIsAuthenticated(true);
      setIsNewUser(false);
    }
  }, []);

  const ensureRecoverySessionFromParams = useCallback(
    async (params: {
      url?: string | null;
      code?: string;
      token_hash?: string;
      access_token?: string;
      refresh_token?: string;
      type?: string;
      error?: string;
      error_description?: string;
    }): Promise<{ hasSession: boolean; error: string | null }> => {
      if (!isSupabaseConfigured) {
        return {
          hasSession: false,
          error: 'Supabase URL or key is missing in your .env file.',
        };
      }

      const { data: existingData } = await supabase.auth.getSession();
      if (existingData.session) {
        pendingRecoveryRef.current = true;
        setIsPasswordRecovery(true);
        setRecoveryLinkError(null);
        await hydrateSessionUser(existingData.session);
        return { hasSession: true, error: null };
      }

      if (params.url) {
        const res = await createSessionFromUrl(params.url, {
          forceRecoveryIfAuthCode: true,
        });
        if (res.session) {
          pendingRecoveryRef.current = true;
          setIsPasswordRecovery(true);
          setRecoveryLinkError(null);
          await hydrateSessionUser(res.session);
          return { hasSession: true, error: null };
        }
        if (res.error) {
          setRecoveryLinkError(res.error);
          return { hasSession: false, error: res.error };
        }
      }

      if (
        params.code ||
        params.token_hash ||
        (params.access_token && params.refresh_token) ||
        params.error ||
        params.error_description
      ) {
        const res = await establishSessionFromParams(params);
        if (res.session) {
          pendingRecoveryRef.current = true;
          setIsPasswordRecovery(true);
          setRecoveryLinkError(null);
          await hydrateSessionUser(res.session);
          return { hasSession: true, error: null };
        }
        if (res.error) {
          setRecoveryLinkError(res.error);
          return { hasSession: false, error: res.error };
        }
      }

      const { data: finalData } = await supabase.auth.getSession();
      if (finalData.session) {
        pendingRecoveryRef.current = true;
        setIsPasswordRecovery(true);
        setRecoveryLinkError(null);
        await hydrateSessionUser(finalData.session);
        return { hasSession: true, error: null };
      }

      return { hasSession: false, error: null };
    },
    [hydrateSessionUser]
  );

  const processIncomingAuthUrl = useCallback(
    async (rawUrl: string): Promise<boolean> => {
      if (!rawUrl || rawUrl.includes('medifamily://sos')) {
        return false;
      }
      if (lastProcessedUrlRef.current === rawUrl) {
        return false;
      }
      lastProcessedUrlRef.current = rawUrl;

      const explicitRecovery = isRecoveryUrl(rawUrl);
      const syncFallback =
        pendingResetMemoryRef.current &&
        hasAuthCredentialsInUrl(rawUrl) &&
        !isExplicitSignupConfirmationUrl(rawUrl);

      // Mark recovery synchronously BEFORE awaiting storage/network so _layout cannot race to Sign-In
      if (explicitRecovery || syncFallback) {
        pendingRecoveryRef.current = true;
        if (mountedRef.current) {
          setIsPasswordRecovery(true);
        }
      }

      const recentReset = await hasRecentPendingPasswordReset();
      const fallbackRecovery =
        (pendingResetMemoryRef.current || recentReset) &&
        hasAuthCredentialsInUrl(rawUrl) &&
        !isExplicitSignupConfirmationUrl(rawUrl);

      if ((explicitRecovery || fallbackRecovery) && mountedRef.current) {
        pendingRecoveryRef.current = true;
        setIsPasswordRecovery(true);
      }

      const { session, isRecovery, isEmailConfirmation, error } =
        await createSessionFromUrl(rawUrl, {
          forceRecoveryIfAuthCode: fallbackRecovery,
        });
      if (!mountedRef.current) return false;

      if (isRecovery || pendingRecoveryRef.current) {
        setIsPasswordRecovery(true);
        setRecoveryLinkError(error || null);
        if (session) {
          await hydrateSessionUser(session);
        }
        return false;
      }

      if (isEmailConfirmation || isEmailConfirmationUrl(rawUrl)) {
        if (activeUserIdRef.current !== null) {
          await supabase.auth.signOut().catch(() => {});
        }
        await hydrateSessionUser(null);
        setEmailConfirmationNotice(prev =>
          prev?.confirmed
            ? prev
            : error
              ? { confirmed: false, error }
              : { confirmed: true }
        );
        return true;
      }

      return false;
    },
    [hydrateSessionUser]
  );

  useEffect(() => {
    mountedRef.current = true;
    let active = true;

    async function initAuth() {
      try {
        if (isSupabaseConfigured) {
          let handledConfirmationRedirect = false;
          const initialUrl =
            Linking.getLinkingURL() ||
            (await Linking.getInitialURL().catch(() => null));
          if (initialUrl && !initialUrl.includes('medifamily://sos')) {
            handledConfirmationRedirect = await processIncomingAuthUrl(initialUrl);
          }

          if (!handledConfirmationRedirect) {
            const { data } = await supabase.auth.getSession();
            if (active) {
              await hydrateSessionUser(data.session);
            }
          }
        }
      } catch (e) {
        console.error('Failed to initialize Supabase auth', e);
      } finally {
        if (active) {
          setIsLoading(false);
        }
      }
    }

    initAuth();

    const { data: authSub } = supabase.auth.onAuthStateChange(
      (event, session) => {
        if (!active) return;

        if (event === 'PASSWORD_RECOVERY' || pendingRecoveryRef.current) {
          pendingRecoveryRef.current = true;
          setIsPasswordRecovery(true);
        } else if (event === 'SIGNED_OUT') {
          pendingRecoveryRef.current = false;
          setIsPasswordRecovery(false);
        }

        void hydrateSessionUser(session);
      }
    );

    const urlSub = Linking.addEventListener('url', event => {
      if (!event.url || event.url.includes('medifamily://sos')) return;
      void processIncomingAuthUrl(event.url);
    });

    const appStateSub = AppState.addEventListener('change', state => {
      if (state !== 'active' || !active) return;
      void (async () => {
        const resumedUrl =
          Linking.getLinkingURL() ||
          (await Linking.getInitialURL().catch(() => null));
        if (resumedUrl && !resumedUrl.includes('medifamily://sos')) {
          await processIncomingAuthUrl(resumedUrl);
        }
      })();
    });

    return () => {
      mountedRef.current = false;
      active = false;
      authSub.subscription.unsubscribe();
      urlSub.remove();
      appStateSub.remove();
    };
  }, [hydrateSessionUser, processIncomingAuthUrl]);

  useEffect(() => {
    if (!liveLinkingUrl) return;
    void processIncomingAuthUrl(liveLinkingUrl);
  }, [liveLinkingUrl, processIncomingAuthUrl]);

  const signIn = async (
    email: string,
    password: string
  ): Promise<AuthActionResult> => {
    if (!isSupabaseConfigured) {
      return { error: 'Supabase URL or key is missing in your .env file.' };
    }

    const { data, error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });

    if (error) {
      return formatSupabaseAuthError(error);
    }

    if (data.session) {
      pendingResetMemoryRef.current = false;
      await clearPendingPasswordReset();
      setEmailConfirmationNotice(null);
      await hydrateSessionUser(data.session);
    }

    return { error: null };
  };

  const signUp = async (
    name: string,
    email: string,
    password: string,
    vitals?: Partial<UserProfile>
  ): Promise<AuthActionResult> => {
    if (!isSupabaseConfigured) {
      return { error: 'Supabase URL or key is missing in your .env file.' };
    }

    const cleanName = name.trim();
    const cleanEmail = email.trim();
    pendingResetMemoryRef.current = false;
    setEmailConfirmationNotice(null);
    await clearPendingPasswordReset();

    const { data, error } = await supabase.auth.signUp({
      email: cleanEmail,
      password,
      options: {
        data: {
          full_name: cleanName,
        },
        emailRedirectTo: Linking.createURL('signin'),
      },
    });

    if (error) {
      return formatSupabaseAuthError(error);
    }

    // When email confirmation is enabled and the email is already registered,
    // Supabase returns a user with empty identities and does NOT send an email.
    if (
      data.user &&
      Array.isArray(data.user.identities) &&
      data.user.identities.length === 0
    ) {
      return {
        error:
          'An account with this email already exists. Please sign in instead or reset your password.',
        userAlreadyExists: true,
      };
    }

    if (data.user) {
      const initialProfile: UserProfile = {
        name: cleanName,
        email: cleanEmail,
        phone: vitals?.phone?.trim() || '',
        photo: vitals?.photo,
        remindersEnabled: true,
        age: vitals?.age?.trim() || '',
        height: vitals?.height?.trim() || '',
        weight: vitals?.weight?.trim() || '',
        bloodGroup: vitals?.bloodGroup?.trim() || '',
        existingDiseases: vitals?.existingDiseases?.trim() || '',
      };

      await AsyncStorage.setItem(
        `${PROFILE_KEY_PREFIX}${data.user.id}`,
        JSON.stringify(initialProfile)
      );
      await AsyncStorage.setItem(
        `${TOUR_DONE_KEY_PREFIX}${data.user.id}`,
        'false'
      );
    }

    if (!data.session) {
      return { error: null, needsEmailConfirmation: true };
    }

    await hydrateSessionUser(data.session);
    return { error: null, needsEmailConfirmation: false };
  };

  const resendConfirmationEmail = async (
    email: string
  ): Promise<AuthActionResult> => {
    if (!isSupabaseConfigured) {
      return { error: 'Supabase URL or key is missing in your .env file.' };
    }

    const cleanEmail = email.trim();
    if (!cleanEmail) {
      return { error: 'Enter your email address first.' };
    }
    pendingResetMemoryRef.current = false;
    await clearPendingPasswordReset();

    const { error } = await supabase.auth.resend({
      type: 'signup',
      email: cleanEmail,
      options: {
        emailRedirectTo: Linking.createURL('signin'),
      },
    });

    if (error) {
      return formatSupabaseAuthError(error);
    }

    return { error: null };
  };

  const verifySignupOtp = async (
    email: string,
    token: string
  ): Promise<AuthActionResult> => {
    if (!isSupabaseConfigured) {
      return { error: 'Supabase URL or key is missing in your .env file.' };
    }

    const cleanEmail = email.trim();
    const cleanToken = token.replace(/\s+/g, '').trim();
    if (!cleanEmail) {
      return { error: 'Enter your email address first.' };
    }
    if (cleanToken.length < 6) {
      return { error: 'Enter the 6-digit verification code from your email.' };
    }

    const { error } = await supabase.auth.verifyOtp({
      email: cleanEmail,
      token: cleanToken,
      type: 'signup',
    });

    if (error) {
      return formatSupabaseAuthError(error);
    }

    pendingResetMemoryRef.current = false;
    await clearPendingPasswordReset();
    await supabase.auth.signOut().catch(() => {});
    await hydrateSessionUser(null);
    setEmailConfirmationNotice({ confirmed: true });
    return { error: null };
  };

  const signInWithGoogle = async (): Promise<AuthActionResult> => {
    if (!isSupabaseConfigured) {
      return { error: 'Supabase URL or key is missing in your .env file.' };
    }

    try {
      const redirectTo = Linking.createURL('/');

      const { data, error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo,
          skipBrowserRedirect: true,
        },
      });

      if (error) {
        return { error: error.message };
      }

      if (!data?.url) {
        return { error: 'Could not start Google sign-in.' };
      }

      const res = await WebBrowser.openAuthSessionAsync(data.url, redirectTo);

      if (res.type === 'cancel' || res.type === 'dismiss') {
        return { error: null, cancelled: true };
      }

      if (res.type !== 'success' || !res.url) {
        return { error: 'Google sign-in did not complete.' };
      }

      const { session, error: sessionErr } = await createSessionFromUrl(
        res.url
      );
      if (sessionErr) {
        return { error: sessionErr };
      }

      if (session) {
        await hydrateSessionUser(session);
      }

      return { error: null };
    } catch (e) {
      return {
        error: e instanceof Error ? e.message : 'Google sign-in failed.',
      };
    }
  };

  const sendPasswordReset = async (
    email: string
  ): Promise<AuthActionResult> => {
    if (!isSupabaseConfigured) {
      return { error: 'Supabase URL or key is missing in your .env file.' };
    }

    setEmailConfirmationNotice(null);
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: Linking.createURL('reset'),
    });

    if (error) {
      return formatSupabaseAuthError(error);
    }

    pendingResetMemoryRef.current = true;
    await markPendingPasswordReset();
    return { error: null };
  };

  const verifyRecoveryOtpAndUpdatePassword = async (
    email: string,
    token: string,
    newPassword: string
  ): Promise<AuthActionResult> => {
    if (!isSupabaseConfigured) {
      return { error: 'Supabase URL or key is missing in your .env file.' };
    }

    const cleanEmail = email.trim();
    const cleanToken = token.replace(/\s+/g, '').trim();
    if (!cleanEmail) {
      return { error: 'Enter your registered email address.' };
    }
    if (cleanToken.length < 6) {
      return { error: 'Enter the 6-digit verification code from your email.' };
    }

    const { error: verifyError } = await supabase.auth.verifyOtp({
      email: cleanEmail,
      token: cleanToken,
      type: 'recovery',
    });

    if (verifyError) {
      return formatSupabaseAuthError(verifyError);
    }

    const { error: updateError } = await supabase.auth.updateUser({
      password: newPassword,
    });

    if (updateError) {
      return formatSupabaseAuthError(updateError);
    }

    pendingResetMemoryRef.current = false;
    await clearPendingPasswordReset();
    pendingRecoveryRef.current = false;
    setIsPasswordRecovery(false);
    setRecoveryLinkError(null);
    Linking.clearInitialURL();
    await supabase.auth.signOut().catch(() => {});
    await hydrateSessionUser(null);
    return { error: null };
  };

  const updatePassword = async (
    newPassword: string
  ): Promise<AuthActionResult> => {
    if (!isSupabaseConfigured) {
      return { error: 'Supabase URL or key is missing in your .env file.' };
    }

    const { data: sessionData } = await supabase.auth.getSession();
    if (!sessionData.session) {
      return {
        error:
          'Your reset link has expired or is missing an active session. Please request a new reset link on Forgot Password.',
      };
    }

    const { error } = await supabase.auth.updateUser({
      password: newPassword,
    });

    if (error) {
      return formatSupabaseAuthError(error);
    }

    pendingResetMemoryRef.current = false;
    await clearPendingPasswordReset();
    pendingRecoveryRef.current = false;
    setIsPasswordRecovery(false);
    setRecoveryLinkError(null);
    Linking.clearInitialURL();
    await supabase.auth.signOut();
    return { error: null };
  };

  const cancelPasswordRecovery = async () => {
    pendingResetMemoryRef.current = false;
    await clearPendingPasswordReset();
    pendingRecoveryRef.current = false;
    setIsPasswordRecovery(false);
    setRecoveryLinkError(null);
    Linking.clearInitialURL();
    activeUserIdRef.current = null;
    setUser(DEFAULT_USER);
    setIsAuthenticated(false);
    if (isSupabaseConfigured) {
      await supabase.auth.signOut();
    }
  };

  const signOut = async () => {
    pendingRecoveryRef.current = false;
    setIsPasswordRecovery(false);
    activeUserIdRef.current = null;
    setUser(DEFAULT_USER);
    setIsAuthenticated(false);
    setIsNewUser(false);
    if (isSupabaseConfigured) {
      await supabase.auth.signOut();
    }
  };

  const updateProfile = async (profileData: Partial<UserProfile>) => {
    const updatedUser: UserProfile = {
      ...user,
      ...profileData,
      name: (profileData.name !== undefined ? profileData.name : user.name).trim(),
      email: (profileData.email !== undefined ? profileData.email : user.email).trim(),
      phone: (profileData.phone !== undefined ? profileData.phone : user.phone).trim(),
    };
    setUser(updatedUser);

    const uid = activeUserIdRef.current;
    if (uid) {
      await AsyncStorage.setItem(
        `${PROFILE_KEY_PREFIX}${uid}`,
        JSON.stringify(updatedUser)
      );
    }

    if (isSupabaseConfigured && profileData.name !== undefined) {
      await supabase.auth
        .updateUser({
          data: { full_name: updatedUser.name },
        })
        .catch(() => {});
    }
  };

  const toggleReminders = async (): Promise<boolean> => {
    const nextState = !user.remindersEnabled;
    const updatedUser: UserProfile = {
      ...user,
      remindersEnabled: nextState,
    };
    setUser(updatedUser);

    const uid = activeUserIdRef.current;
    if (uid) {
      await AsyncStorage.setItem(
        `${PROFILE_KEY_PREFIX}${uid}`,
        JSON.stringify(updatedUser)
      );
    }
    return nextState;
  };

  const completeTour = async () => {
    setIsNewUser(false);
    const uid = activeUserIdRef.current;
    if (uid) {
      await AsyncStorage.setItem(`${TOUR_DONE_KEY_PREFIX}${uid}`, 'true');
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated,
        isNewUser,
        isLoading,
        isPasswordRecovery,
        recoveryLinkError,
        clearRecoveryLinkError,
        ensureRecoverySessionFromParams,
        emailConfirmationNotice,
        clearEmailConfirmationNotice,
        signIn,
        signUp,
        resendConfirmationEmail,
        verifySignupOtp,
        signInWithGoogle,
        sendPasswordReset,
        verifyRecoveryOtpAndUpdatePassword,
        updatePassword,
        cancelPasswordRecovery,
        signOut,
        updateProfile,
        toggleReminders,
        completeTour,
      }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
