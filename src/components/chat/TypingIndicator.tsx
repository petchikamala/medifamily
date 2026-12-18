import React, { useEffect } from 'react';
import { View, StyleSheet } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withSequence,
  withTiming,
  withDelay,
} from 'react-native-reanimated';
import { AiLogoAvatar } from '@/components/common/Avatar';
import { VerifiedStarIcon } from '@/components/common/SvgIcons';
import { Colors, Radii, Shadows } from '@/constants/theme';

function BouncingDot({ delay }: { delay: number }) {
  const translateY = useSharedValue(0);

  useEffect(() => {
    translateY.value = withDelay(
      delay,
      withRepeat(
        withSequence(
          withTiming(-5, { duration: 250 }),
          withTiming(0, { duration: 250 }),
          withTiming(0, { duration: 500 })
        ),
        -1,
        false
      )
    );
  }, [delay, translateY]);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: translateY.value }],
  }));

  return <Animated.View style={[styles.dot, animatedStyle]} />;
}

export function TypingIndicator() {
  return (
    <View style={styles.container}>
      <View style={styles.doctorMiniWrap}>
        <AiLogoAvatar size={32} />
        <View style={styles.verifiedDot}>
          <VerifiedStarIcon size={7} color="#c2410c" />
        </View>
      </View>

      <View style={styles.bubble}>
        <View style={styles.dotsRow}>
          <BouncingDot delay={0} />
          <BouncingDot delay={150} />
          <BouncingDot delay={300} />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    marginVertical: 6,
    paddingHorizontal: 14,
  },
  doctorMiniWrap: {
    position: 'relative',
    marginTop: 2,
  },
  doctorMini: {
    width: 32,
    height: 32,
    borderRadius: 12,
    backgroundColor: Colors.terracottaSoft,
  },
  verifiedDot: {
    position: 'absolute',
    bottom: -1,
    right: -1,
    backgroundColor: '#ffffff',
    width: 13,
    height: 13,
    borderRadius: 6.5,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#ffedd5',
  },
  bubble: {
    backgroundColor: Colors.paper,
    borderWidth: 1,
    borderColor: Colors.borderLight,
    borderRadius: Radii.lg,
    borderBottomLeftRadius: 4,
    paddingHorizontal: 16,
    paddingVertical: 14,
    ...Shadows.subtle,
  },
  dotsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    height: 14,
  },
  dot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
    backgroundColor: Colors.terracottaLight,
  },
});
