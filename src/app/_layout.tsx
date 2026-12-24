import { useFonts } from 'expo-font';
import { Stack, useRouter, useSegments } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useRef } from 'react';
import { View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import {
  Figtree_400Regular,
  Figtree_500Medium,
  Figtree_600SemiBold,
  Figtree_700Bold,
} from '@expo-google-fonts/figtree';
import {
  Fraunces_600SemiBold,
  Fraunces_700Bold,
} from '@expo-google-fonts/fraunces';
import {
  PlusJakartaSans_600SemiBold,
  PlusJakartaSans_700Bold,
} from '@expo-google-fonts/plus-jakarta-sans';

import { ToastProvider } from '@/components/common/Toast';
import { IncomingSosOverlay } from '@/components/sos/IncomingSosOverlay';
import { SosSheetModal } from '@/components/sos/SosSheetModal';
import { AppTourOverlay } from '@/components/tour/AppTourOverlay';
import { AuthProvider, EmailConfirmationNotice, useAuth } from '@/context/AuthContext';
import { HealthChatProvider } from '@/context/HealthChatContext';
import { SosProvider } from '@/context/SosContext';
import { MeasurableViewRef, TourProvider } from '@/context/TourContext';
import { UploadsProvider } from '@/context/UploadsContext';

SplashScreen.preventAutoHideAsync();

function RootNavigator({ fontsReady }: { fontsReady: boolean }) {
  const {
    isAuthenticated,
    isLoading,
    isPasswordRecovery,
    emailConfirmationNotice,
  } = useAuth();
  const segments = useSegments();
  const router = useRouter();
  const tourRootRef = useRef<MeasurableViewRef>(null);
  const routedConfirmationRef = useRef<EmailConfirmationNotice | null>(null);

  useEffect(() => {
    if (!fontsReady) return;
    SplashScreen.hideAsync().catch(() => { });
  }, [fontsReady]);

  useEffect(() => {
    if (isLoading) return;

    const segList = segments as string[];
    const inAuthGroup = segList[0] === '(auth)';
    const onResetScreen = inAuthGroup && segList[1] === 'reset';
    const onSignInScreen = inAuthGroup && segList[1] === 'signin';

    if (isPasswordRecovery) {
      if (!onResetScreen) {
        router.replace('/(auth)/reset' as any);
      }
      return;
    }

    if (!emailConfirmationNotice) {
      routedConfirmationRef.current = null;
    } else if (
      !isAuthenticated &&
      routedConfirmationRef.current !== emailConfirmationNotice
    ) {
      routedConfirmationRef.current = emailConfirmationNotice;
      if (!onSignInScreen) {
        router.replace('/(auth)/signin' as any);
      }
      return;
    }

    if (!isAuthenticated && !inAuthGroup) {
      router.replace('/(auth)/signin' as any);
    } else if (isAuthenticated && inAuthGroup) {
      router.replace('/' as any);
    }
  }, [
    isAuthenticated,
    isLoading,
    isPasswordRecovery,
    emailConfirmationNotice,
    segments,
    router,
  ]);

  return (
    <View ref={tourRootRef} collapsable={false} style={{ flex: 1 }}>
      <Stack
        screenOptions={{
          headerShown: false,
          animation: 'fade',
          contentStyle: { backgroundColor: '#f7f3ed' },
        }}>
        <Stack.Screen name="(auth)" options={{ headerShown: false }} />
        <Stack.Screen name="(app)" options={{ headerShown: false }} />
      </Stack>
      <AppTourOverlay rootRef={tourRootRef} />
      <SosSheetModal />
      <IncomingSosOverlay />
    </View>
  );
}

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    Figtree_400Regular,
    Figtree_500Medium,
    Figtree_600SemiBold,
    Figtree_700Bold,
    Fraunces_600SemiBold,
    Fraunces_700Bold,
    PlusJakartaSans_600SemiBold,
    PlusJakartaSans_700Bold,
  });

  const fontsReady = fontsLoaded || Boolean(fontError);

  if (!fontsReady) {
    return null;
  }

  return (
    <SafeAreaProvider>
      <StatusBar style="dark" />
      <AuthProvider>
        <HealthChatProvider>
          <UploadsProvider>
            <SosProvider>
              <TourProvider>
                <ToastProvider>
                  <RootNavigator fontsReady={fontsReady} />
                </ToastProvider>
              </TourProvider>
            </SosProvider>
          </UploadsProvider>
        </HealthChatProvider>
      </AuthProvider>
    </SafeAreaProvider>
  );
}
