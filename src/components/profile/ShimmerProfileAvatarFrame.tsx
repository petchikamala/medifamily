import React, { useEffect, useState } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import { Colors } from '@/constants/theme';

interface ShimmerProfileAvatarFrameProps {
  children: React.ReactNode;
  size?: number;
}

/**
 * High-contrast circular avatar frame with animated diagonal shimmer
 * and subtle twinkling glitter sparkles across both the ring and profile image.
 */
export function ShimmerProfileAvatarFrame({
  children,
  size = 64,
}: ShimmerProfileAvatarFrameProps) {
  const [shimmerAnim] = useState(() => new Animated.Value(0));
  const [glintAnim] = useState(() => new Animated.Value(0));

  useEffect(() => {
    const shimmerLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(shimmerAnim, {
          toValue: 1,
          duration: 1350,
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
          duration: 900,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(glintAnim, {
          toValue: 0,
          duration: 900,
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

  const outerSize = size + 10;
  const innerSize = size + 4;

  const sweepTranslateX = shimmerAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [-outerSize, outerSize],
  });

  const avatarSweepTranslateX = shimmerAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [-innerSize, innerSize],
  });

  const sparkA = glintAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0.25, 0.95],
  });

  const sparkB = glintAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0.9, 0.2],
  });

  return (
    <View
      style={[
        styles.outerRing,
        {
          width: outerSize,
          height: outerSize,
          borderRadius: outerSize / 2,
        },
      ]}>
      {/* Animated Diagonal Shimmer Sweep on the Circular Frame */}
      <Animated.View
        pointerEvents="none"
        style={[
          styles.shimmerBand,
          {
            transform: [
              { translateX: sweepTranslateX },
              { rotate: '-28deg' },
            ],
          },
        ]}
      />

      {/* Twinkling Corner Sparkle Dots on the Ring */}
      <Animated.View
        pointerEvents="none"
        style={[styles.glintTopLeft, { opacity: sparkA }]}
      />
      <Animated.View
        pointerEvents="none"
        style={[styles.glintBottomLeft, { opacity: sparkB }]}
      />
      <Animated.View
        pointerEvents="none"
        style={[styles.glintTopRight, { opacity: sparkB }]}
      />

      {/* Inner Contrasting Rim + Subtle Shimmer/Glitter Over the Profile Picture */}
      <View
        style={[
          styles.innerRim,
          {
            width: innerSize,
            height: innerSize,
            borderRadius: innerSize / 2,
          },
        ]}>
        {children}

        <Animated.View
          pointerEvents="none"
          style={[
            styles.avatarShimmerSweep,
            {
              transform: [
                { translateX: avatarSweepTranslateX },
                { rotate: '-25deg' },
              ],
            },
          ]}
        />
        <Animated.View
          pointerEvents="none"
          style={[styles.avatarGlintOne, { opacity: sparkA }]}
        />
        <Animated.View
          pointerEvents="none"
          style={[styles.avatarGlintTwo, { opacity: sparkB }]}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  outerRing: {
    backgroundColor: '#fed7aa',
    borderWidth: 2,
    borderColor: '#fff7ed',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    position: 'relative',
  },
  shimmerBand: {
    position: 'absolute',
    top: -16,
    bottom: -16,
    width: 22,
    backgroundColor: 'rgba(255, 255, 255, 0.72)',
  },
  glintTopLeft: {
    position: 'absolute',
    top: 4,
    left: 11,
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#ffffff',
    zIndex: 2,
  },
  glintBottomLeft: {
    position: 'absolute',
    bottom: 6,
    left: 10,
    width: 3.5,
    height: 3.5,
    borderRadius: 1.75,
    backgroundColor: '#fffbeb',
    zIndex: 2,
  },
  glintTopRight: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 3.5,
    height: 3.5,
    borderRadius: 1.75,
    backgroundColor: '#ffffff',
    zIndex: 2,
  },
  innerRim: {
    zIndex: 3,
    backgroundColor: Colors.paper,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: Colors.terracottaDark,
    overflow: 'hidden',
    position: 'relative',
  },
  avatarShimmerSweep: {
    position: 'absolute',
    top: -14,
    bottom: -14,
    width: 18,
    backgroundColor: 'rgba(255, 255, 255, 0.38)',
    zIndex: 4,
  },
  avatarGlintOne: {
    position: 'absolute',
    top: 10,
    right: 11,
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#ffffff',
    zIndex: 5,
  },
  avatarGlintTwo: {
    position: 'absolute',
    bottom: 11,
    left: 11,
    width: 3,
    height: 3,
    borderRadius: 1.5,
    backgroundColor: '#fff7ed',
    zIndex: 5,
  },
});
