import AsyncStorage from '@react-native-async-storage/async-storage';
import { Session, User as SupabaseUser } from '@supabase/supabase-js';
import * as Linking from 'expo-linking';
import * as WebBrowser from 'expo-web-browser';
import React, {
  createContext,
  ReactNode,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';
import {
  createSessionFromUrl,
  isRecoveryUrl,
  isSupabaseConfigured,
  supabase,
} from '@/lib/supabase';
import { UserProfile } from '@/types';

WebBrowser.maybeCompleteAuthSession();

const PROFILE_KEY_PREFIX = '@medifamily_profile_';
const TOUR_DONE_KEY_PREFIX = '@medifamily_tour_done_';

export interface AuthActionResult {
  error: string | null;
  needsEmailConfirmation?: boolean;
  cancelled?: boolean;
  rateLimited?: boolean;
  emailNotConfirmed?: boolean;
  userAlreadyExists?: boolean;
}

interface AuthContextType {
  user: UserProfile;
  isAuthenticated: boolean;
  isNewUser: boolean;
  isLoading: boolean;
  isPasswordRecovery: boolean;
  signIn: (email: string, password: string) => Promise<AuthActionResult>;
  signUp: (
    name: string,
    email: string,
    password: string,
    vitals?: Partial<UserProfile>
  ) => Promise<AuthActionResult>;
  resendConfirmationEmail: (email: string) => Promise<AuthActionResult>;
  signInWithGoogle: () => Promise<AuthActionResult>;
  sendPasswordReset: (email: string) => Promise<AuthActionResult>;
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
  signIn: async () => ({ error: null }),
  signUp: async () => ({ error: null }),
  resendConfirmationEmail: async () => ({ error: null }),
  signInWithGoogle: async () => ({ error: null }),
  sendPasswordReset: async () => ({ error: null }),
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
  const activeUserIdRef = useRef<string | null>(null);
  const pendingRecoveryRef = useRef<boolean>(false);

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

  useEffect(() => {
    let active = true;

    async function initAuth() {
      try {
        if (isSupabaseConfigured) {
          const initialUrl = await Linking.getInitialURL().catch(() => null);
          if (initialUrl && !initialUrl.includes('medifamily://sos')) {
            // Mark recovery BEFORE exchanging the code so SIGNED_IN events cannot race to the chat page
            if (isRecoveryUrl(initialUrl)) {
              pendingRecoveryRef.current = true;
              if (active) setIsPasswordRecovery(true);
            }
            const { isRecovery } = await createSessionFromUrl(initialUrl);
            if (active && (isRecovery || pendingRecoveryRef.current)) {
              setIsPasswordRecovery(true);
            }
          }

          const { data } = await supabase.auth.getSession();
          if (active) {
            await hydrateSessionUser(data.session);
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
      if (isRecoveryUrl(event.url)) {
        pendingRecoveryRef.current = true;
        setIsPasswordRecovery(true);
      }
      void createSessionFromUrl(event.url).then(({ isRecovery }) => {
        if (active && (isRecovery || pendingRecoveryRef.current)) {
          setIsPasswordRecovery(true);
        }
      });
    });

    return () => {
      active = false;
      authSub.subscription.unsubscribe();
      urlSub.remove();
    };
  }, [hydrateSessionUser]);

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

    const { data, error } = await supabase.auth.signUp({
      email: cleanEmail,
      password,
      options: {
        data: {
          full_name: cleanName,
        },
        emailRedirectTo: Linking.createURL('/'),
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

    const { error } = await supabase.auth.resend({
      type: 'signup',
      email: cleanEmail,
      options: {
        emailRedirectTo: Linking.createURL('/'),
      },
    });

    if (error) {
      return formatSupabaseAuthError(error);
    }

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

    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: Linking.createURL('reset'),
    });

    if (error) {
      return formatSupabaseAuthError(error);
    }

    return { error: null };
  };

  const updatePassword = async (
    newPassword: string
  ): Promise<AuthActionResult> => {
    if (!isSupabaseConfigured) {
      return { error: 'Supabase URL or key is missing in your .env file.' };
    }

    const { error } = await supabase.auth.updateUser({
      password: newPassword,
    });

    if (error) {
      return formatSupabaseAuthError(error);
    }

    pendingRecoveryRef.current = false;
    setIsPasswordRecovery(false);
    await supabase.auth.signOut();
    return { error: null };
  };

  const cancelPasswordRecovery = async () => {
    pendingRecoveryRef.current = false;
    setIsPasswordRecovery(false);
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
        signIn,
        signUp,
        resendConfirmationEmail,
        signInWithGoogle,
        sendPasswordReset,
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
