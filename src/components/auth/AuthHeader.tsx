import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Image } from 'expo-image';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BackIcon, MedicalLogo } from '@/components/common/SvgIcons';
import { Colors, Fonts } from '@/constants/theme';

interface AuthHeaderProps {
  title: string;
  subtitle: string;
  compact?: boolean;
  fillAvailable?: boolean;
  onBack?: () => void;
}

const AUTH_HEADER_BG = require('@/assets/images/auth-header-bg.jpg');

/**
 * Shared hero header for auth screens featuring the MediFamily terracotta
 * healthcare background illustration with crisp, legible brand copy.
 */
export function AuthHeader({
  title,
  subtitle,
  compact = false,
  fillAvailable = false,
  onBack,
}: AuthHeaderProps) {
  const insets = useSafeAreaInsets();
  const minHeroHeight = (compact ? 154 : 184) + insets.top;
  const contentTopPadding =
    insets.top + (onBack ? (compact ? 50 : 56) : compact ? 12 : 16);

  return (
    <View
      style={[
        styles.container,
        fillAvailable && styles.containerFill,
        {
          minHeight: minHeroHeight,
          paddingTop: contentTopPadding,
        },
      ]}>
      {/* MediFamily Terracotta Hero Background Illustration */}
      <Image
        source={AUTH_HEADER_BG}
        style={styles.bgImage}
        contentFit="cover"
        contentPosition="right center"
        accessibilityLabel="Medi Family healthcare illustration"
      />

      {onBack && (
        <TouchableOpacity
          style={[
            styles.backButton,
            { top: insets.top + (compact ? 6 : 10) },
          ]}
          onPress={onBack}
          accessibilityRole="button"
          accessibilityLabel="Go back">
          <BackIcon size={18} color="#ffffff" />
        </TouchableOpacity>
      )}

      {/* Foreground Brand & Screen Heading */}
      <View style={styles.content}>
        <View style={styles.brandBadge}>
          <View style={styles.logoTile}>
            <MedicalLogo size={24} color={Colors.terracotta} />
          </View>
          <Text style={styles.brandTitle}>Medi Family</Text>
        </View>

        <Text style={styles.title}>{title}</Text>
        <Text style={styles.subtitle}>{subtitle}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    justifyContent: 'flex-end',
    position: 'relative',
    overflow: 'hidden',
    backgroundColor: Colors.terracottaDark,
    marginBottom: -22,
    paddingHorizontal: 22,
    paddingBottom: 38,
  },
  containerFill: {
    flex: 1,
  },
  bgImage: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  content: {
    zIndex: 1,
    maxWidth: '72%',
  },
  brandBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    marginBottom: 10,
  },
  backButton: {
    position: 'absolute',
    left: 18,
    zIndex: 3,
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.3)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoTile: {
    width: 34,
    height: 34,
    borderRadius: 11,
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#fed7aa',
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandTitle: {
    fontFamily: Fonts.serifBold,
    fontSize: 20,
    color: '#ffffff',
  },
  title: {
    fontFamily: Fonts.serifBold,
    fontSize: 24,
    color: '#ffffff',
    marginBottom: 4,
  },
  subtitle: {
    fontFamily: Fonts.sansMedium,
    fontSize: 13,
    color: Colors.terracottaSoft,
    lineHeight: 18,
  },
});
