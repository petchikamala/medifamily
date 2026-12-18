import React, { useEffect } from 'react';
import { View, ActivityIndicator, StyleSheet } from 'react-native';
import { router } from 'expo-router';
import { useAuth } from '@/context/AuthContext';
import { useSos } from '@/context/SosContext';
import { Colors } from '@/constants/theme';

/**
 * Deep-link landing route (`medifamily://sos`) used by the phone home screen
 * SOS widget to jump straight into the emergency SOS sheet.
 */
export default function SosDeepLinkScreen() {
  const { isAuthenticated, isLoading } = useAuth();
  const { openSosSheet } = useSos();

  useEffect(() => {
    if (isLoading) return;

    const timer = setTimeout(() => {
      if (!isAuthenticated) {
        router.replace('/(auth)/signin' as any);
        return;
      }
      openSosSheet();
      router.replace('/' as any);
    }, 0);

    return () => clearTimeout(timer);
  }, [isAuthenticated, isLoading, openSosSheet]);

  return (
    <View style={styles.container}>
      <ActivityIndicator size="large" color={Colors.terracotta} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f7f3ed',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
