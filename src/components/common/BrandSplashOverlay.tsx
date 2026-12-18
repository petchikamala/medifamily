import React, { useEffect, useState } from 'react';
import { Animated, Easing, StyleSheet, Text, View } from 'react-native';
import { MedicalLogo } from '@/components/common/SvgIcons';
import { Colors, Fonts, Radii, Shadows } from '@/constants/theme';

interface BrandSplashOverlayProps {
  ready: boolean;
}

/**
 * Branded Medi Family launch overlay shown while assets and authentication state
 * finish loading, then fades out smoothly into the active screen.
 */
export function BrandSplashOverlay({ ready }: BrandSplashOverlayProps) {
  const [minHoldDone, setMinHoldDone] = useState(false);
  const [hidden, setHidden] = useState(false);

  const [opacity] = useState(() => new Animated.Value(1));
  const [logoScale] = useState(() => new Animated.Value(0.92));

  useEffect(() => {
    Animated.timing(logoScale, {
      toValue: 1,
      duration: 380,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();

    const timer = setTimeout(() => {
      setMinHoldDone(true);
    }, 900);

    return () => clearTimeout(timer);
  }, [logoScale]);

  useEffect(() => {
    if (!ready || !minHoldDone || hidden) return;

    Animated.timing(opacity, {
      toValue: 0,
      duration: 320,
      easing: Easing.out(Easing.ease),
      useNativeDriver: true,
    }).start(() => {
      setHidden(true);
    });
  }, [hidden, minHoldDone, opacity, ready]);

  if (hidden) return null;

  return (
    <Animated.View
      pointerEvents={ready && minHoldDone ? 'none' : 'auto'}
      style={[styles.overlay, { opacity }]}>
      <Animated.View
        style={[styles.centerWrap, { transform: [{ scale: logoScale }] }]}>
        <View style={styles.outerHalo}>
          <View style={styles.logoCard}>
            <MedicalLogo size={54} color={Colors.terracotta} />
          </View>
        </View>

        <Text style={styles.brandName}>Medi Family</Text>
        <Text style={styles.tagline}>Family Health &amp; Clinical AI</Text>
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 9999,
    backgroundColor: '#f7f3ed',
    alignItems: 'center',
    justifyContent: 'center',
  },
  centerWrap: {
    alignItems: 'center',
    paddingHorizontal: 32,
  },
  outerHalo: {
    width: 116,
    height: 116,
    borderRadius: 36,
    backgroundColor: Colors.terracottaSoft,
    borderWidth: 1.5,
    borderColor: '#fed7aa',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
    ...Shadows.card,
  },
  logoCard: {
    width: 88,
    height: 88,
    borderRadius: Radii.lg,
    backgroundColor: Colors.paper,
    alignItems: 'center',
    justifyContent: 'center',
    ...Shadows.subtle,
  },
  brandName: {
    fontFamily: Fonts.serifBold,
    fontSize: 30,
    color: Colors.ink900,
    letterSpacing: -0.4,
    marginBottom: 6,
  },
  tagline: {
    fontFamily: Fonts.sansMedium,
    fontSize: 13.5,
    color: Colors.ink500,
    letterSpacing: 0.2,
  },
});
