import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { UserProfile } from '@/types';

const AUTH_STORAGE_KEY = '@medifamily_auth_user';
const AUTH_STATE_KEY = '@medifamily_is_authenticated';
const NEW_USER_TOUR_KEY = '@medifamily_is_new_user';

interface AuthContextType {
  user: UserProfile;
  isAuthenticated: boolean;
  isNewUser: boolean;
  isLoading: boolean;
  signIn: (email: string, name?: string) => Promise<void>;
  signUp: (
    name: string,
    email: string,
    vitals?: Partial<UserProfile>
  ) => Promise<void>;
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
  signIn: async () => {},
  signUp: async () => {},
  signOut: async () => {},
  updateProfile: async () => {},
  toggleReminders: async () => true,
  completeTour: async () => {},
});

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<UserProfile>(DEFAULT_USER);
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);
  const [isNewUser, setIsNewUser] = useState<boolean>(false);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  useEffect(() => {
    async function loadAuth() {
      try {
        const storedUser = await AsyncStorage.getItem(AUTH_STORAGE_KEY);
        const storedAuthState = await AsyncStorage.getItem(AUTH_STATE_KEY);
        const storedNewUser = await AsyncStorage.getItem(NEW_USER_TOUR_KEY);
        if (storedUser) {
          setUser(JSON.parse(storedUser));
        }
        if (storedAuthState !== null) {
          setIsAuthenticated(JSON.parse(storedAuthState));
        }
        if (storedNewUser !== null) {
          setIsNewUser(JSON.parse(storedNewUser));
        }
      } catch (e) {
        console.error('Failed to load auth state', e);
      } finally {
        setIsLoading(false);
      }
    }
    loadAuth();
  }, []);

  const signIn = async (email: string, customName?: string) => {
    const derivedName = customName || (email.includes('@') ? email.split('@')[0] : 'User');
    const updatedUser: UserProfile = {
      ...user,
      email: email.trim(),
      name: derivedName,
    };
    setUser(updatedUser);
    setIsAuthenticated(true);
    setIsNewUser(false);
    await AsyncStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(updatedUser));
    await AsyncStorage.setItem(AUTH_STATE_KEY, JSON.stringify(true));
    await AsyncStorage.setItem(NEW_USER_TOUR_KEY, JSON.stringify(false));
  };

  const signUp = async (
    name: string,
    email: string,
    vitals?: Partial<UserProfile>
  ) => {
    const updatedUser: UserProfile = {
      name: name.trim(),
      email: email.trim(),
      phone: vitals?.phone?.trim() || '',
      photo: vitals?.photo,
      remindersEnabled: user.remindersEnabled ?? true,
      age: vitals?.age?.trim() || '',
      height: vitals?.height?.trim() || '',
      weight: vitals?.weight?.trim() || '',
      bloodGroup: vitals?.bloodGroup?.trim() || '',
      existingDiseases: vitals?.existingDiseases?.trim() || '',
    };
    setUser(updatedUser);
    setIsAuthenticated(true);
    setIsNewUser(true);
    await AsyncStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(updatedUser));
    await AsyncStorage.setItem(AUTH_STATE_KEY, JSON.stringify(true));
    await AsyncStorage.setItem(NEW_USER_TOUR_KEY, JSON.stringify(true));
  };

  const signOut = async () => {
    const resetUser: UserProfile = {
      ...DEFAULT_USER,
      remindersEnabled: user.remindersEnabled,
    };
    setUser(resetUser);
    setIsAuthenticated(false);
    setIsNewUser(false);
    await AsyncStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(resetUser));
    await AsyncStorage.setItem(AUTH_STATE_KEY, JSON.stringify(false));
    await AsyncStorage.setItem(NEW_USER_TOUR_KEY, JSON.stringify(false));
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
    await AsyncStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(updatedUser));
  };

  const toggleReminders = async (): Promise<boolean> => {
    const nextState = !user.remindersEnabled;
    const updatedUser: UserProfile = {
      ...user,
      remindersEnabled: nextState,
    };
    setUser(updatedUser);
    await AsyncStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(updatedUser));
    return nextState;
  };

  const completeTour = async () => {
    setIsNewUser(false);
    await AsyncStorage.setItem(NEW_USER_TOUR_KEY, JSON.stringify(false));
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated,
        isNewUser,
        isLoading,
        signIn,
        signUp,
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
