import React, { useEffect, useState } from 'react';
import {
  Animated,
  Easing,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SosShieldIcon } from '@/components/common/SvgIcons';
import { Colors, Fonts, Radii, Shadows } from '@/constants/theme';

interface ShimmerSosButtonProps {
  onPress: () => void;
}

/**
 * Floating SOS pill button anchored above the chat input bar with a subtle
 * animated shimmer sweep and gentle glitter sparkles across its terracotta background.
 */
export function ShimmerSosButton({ onPress }: ShimmerSosButtonProps) {
  const [shimmerAnim] = useState(() => new Animated.Value(0));
  const [glintAnim] = useState(() => new Animated.Value(0));

  useEffect(() => {
    const shimmerLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(shimmerAnim, {
          toValue: 1,
          duration: 1100,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.delay(1400),
        Animated.timing(shimmerAnim, {
          toValue: 0,
          duration: 0,
          useNativeDriver: true,
        }),
      ])
    );

    const glintLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(glintAnim, {
          toValue: 1,
          duration: 850,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(glintAnim, {
          toValue: 0,
          duration: 850,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ])
    );

    shimmerLoop.start();
    glintLoop.start();

    return () => {
      shimmerLoop.stop();
      glintLoop.stop();
    };
  }, [glintAnim, shimmerAnim]);

  const sweepTranslateX = shimmerAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [-44, 102],
  });

  const glintOpacityA = glintAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0.22, 0.85],
  });

  const glintOpacityB = glintAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0.8, 0.2],
  });

  return (
    <TouchableOpacity
      style={styles.button}
      onPress={onPress}
      activeOpacity={0.85}
      accessibilityRole="button"
      accessibilityLabel="Open Emergency SOS">
      {/* Subtle Shimmer Sweep Band */}
      <Animated.View
        pointerEvents="none"
        style={[
          styles.shimmerSweep,
          {
            transform: [
              { translateX: sweepTranslateX },
              { rotate: '-22deg' },
            ],
          },
        ]}
      />

      {/* Gentle Background Glitter Sparkles */}
      <Animated.View
        pointerEvents="none"
        style={[styles.glintDotTop, { opacity: glintOpacityA }]}
      />
      <Animated.View
        pointerEvents="none"
        style={[styles.glintDotMid, { opacity: glintOpacityB }]}
      />
      <Animated.View
        pointerEvents="none"
        style={[styles.glintDotBottom, { opacity: glintOpacityA }]}
      />

      {/* Crisp Legible Foreground */}
      <View style={styles.content}>
        <SosShieldIcon size={16} color="#ffffff" />
        <Text style={styles.label}>SOS</Text>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  button: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: Radii.full,
    backgroundColor: Colors.terracotta,
    borderWidth: 1.5,
    borderColor: '#fed7aa',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    position: 'relative',
    ...Shadows.hover,
  },
  shimmerSweep: {
    position: 'absolute',
    top: -12,
    bottom: -12,
    left: 0,
    width: 24,
    backgroundColor: 'rgba(255, 247, 237, 0.36)',
  },
  glintDotTop: {
    position: 'absolute',
    top: 7,
    right: 12,
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#fff7ed',
  },
  glintDotMid: {
    position: 'absolute',
    top: 12,
    left: 10,
    width: 3,
    height: 3,
    borderRadius: 1.5,
    backgroundColor: '#fde68a',
  },
  glintDotBottom: {
    position: 'absolute',
    bottom: 7,
    right: 26,
    width: 3.5,
    height: 3.5,
    borderRadius: 2,
    backgroundColor: '#fed7aa',
  },
  content: {
    zIndex: 2,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  label: {
    fontFamily: Fonts.sansBold,
    fontSize: 13.5,
    letterSpacing: 0.5,
    color: '#ffffff',
  },
});
