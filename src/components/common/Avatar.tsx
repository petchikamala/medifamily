import React, { useState } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Image } from 'expo-image';
import { MemberRelation } from '@/types';
import { Colors, Fonts } from '@/constants/theme';
import { MedicalLogo } from '@/components/common/SvgIcons';

const RELATION_COLORS: Record<MemberRelation, { bg: string; text: string }> = {
  You: { bg: Colors.terracotta, text: '#ffffff' },
  Mother: { bg: Colors.terracottaLight, text: '#ffffff' },
  Father: { bg: Colors.terracottaDark, text: '#ffffff' },
  Child: { bg: '#f08a6b', text: '#ffffff' },
  Spouse: { bg: '#fdba74', text: Colors.ink900 },
  Sibling: { bg: '#ffedd5', text: Colors.terracotta },
  Other: { bg: '#f5e6d8', text: Colors.ink600 },
};

interface AvatarProps {
  relation?: MemberRelation;
  name?: string;
  photoUrl?: string;
  size?: number;
  radius?: number;
}

/**
 * Displays a user or family member photo when set, otherwise falls back
 * to a circular (or custom-radius) badge with the uppercase first initial.
 */
export function Avatar({
  relation = 'You',
  name = '',
  photoUrl,
  size = 40,
  radius,
}: AvatarProps) {
  const [failedUri, setFailedUri] = useState<string | null>(null);
  const resolvedPhoto = photoUrl?.trim() || undefined;
  const loadError = Boolean(resolvedPhoto && failedUri === resolvedPhoto);
  const initial = (name.trim()[0] || 'U').toUpperCase();
  const palette = RELATION_COLORS[relation] || RELATION_COLORS.Other;
  const borderRadius = radius !== undefined ? radius : Math.round(size / 2);

  if (resolvedPhoto && !loadError) {
    return (
      <View
        style={[
          styles.container,
          {
            width: size,
            height: size,
            borderRadius,
            backgroundColor: palette.bg,
          },
        ]}>
        <Image
          source={{ uri: resolvedPhoto }}
          style={{ width: size, height: size, borderRadius }}
          contentFit="cover"
          onError={() => setFailedUri(resolvedPhoto)}
          transition={200}
        />
      </View>
    );
  }

  return (
    <View
      style={[
        styles.container,
        {
          width: size,
          height: size,
          borderRadius,
          backgroundColor: palette.bg,
        },
      ]}>
      <Text
        style={[
          styles.initialText,
          { color: palette.text, fontSize: Math.round(size * 0.44) },
        ]}>
        {initial}
      </Text>
    </View>
  );
}

/**
 * Official Medi Family logo badge used as the AI assistant avatar in chat.
 */
export function AiLogoAvatar({ size = 32 }: { size?: number }) {
  const radius = Math.round(size * 0.36);
  const logoSize = Math.round(size * 0.62);

  return (
    <View
      style={[
        styles.aiBadge,
        {
          width: size,
          height: size,
          borderRadius: radius,
        },
      ]}>
      <MedicalLogo size={logoSize} color={Colors.terracotta} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  initialText: {
    fontFamily: Fonts.sansBold,
    fontWeight: '700',
  },
  aiBadge: {
    backgroundColor: Colors.terracottaSoft,
    borderWidth: 1.5,
    borderColor: Colors.terracottaDark,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
