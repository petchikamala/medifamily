import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Colors, Fonts, Radii } from '@/constants/theme';

export type AuthBannerTone = 'error' | 'warning' | 'success' | 'info';

interface AuthStatusBannerProps {
  tone: AuthBannerTone;
  title?: string;
  message: string;
  actionLabel?: string;
  onAction?: () => void;
  actionDisabled?: boolean;
}

const TONE_PALETTE: Record<
  AuthBannerTone,
  { bg: string; border: string; title: string; text: string; actionBg: string }
> = {
  error: {
    bg: Colors.alertSoft,
    border: Colors.alertBorder,
    title: Colors.alert,
    text: Colors.ink800,
    actionBg: Colors.alert,
  },
  warning: {
    bg: Colors.honeySoft,
    border: Colors.honeyBorder,
    title: Colors.honey,
    text: Colors.ink800,
    actionBg: Colors.honey,
  },
  success: {
    bg: Colors.emeraldSoft,
    border: Colors.emeraldBorder,
    title: Colors.emerald,
    text: Colors.ink800,
    actionBg: Colors.emerald,
  },
  info: {
    bg: Colors.terracottaSoft,
    border: '#fed7aa',
    title: Colors.terracottaDark,
    text: Colors.ink800,
    actionBg: Colors.terracotta,
  },
};

export function AuthStatusBanner({
  tone,
  title,
  message,
  actionLabel,
  onAction,
  actionDisabled,
}: AuthStatusBannerProps) {
  const palette = TONE_PALETTE[tone];

  return (
    <View
      style={[
        styles.banner,
        { backgroundColor: palette.bg, borderColor: palette.border },
      ]}>
      {Boolean(title) && (
        <Text style={[styles.title, { color: palette.title }]}>{title}</Text>
      )}
      <Text style={[styles.message, { color: palette.text }]}>{message}</Text>
      {Boolean(actionLabel && onAction) && (
        <TouchableOpacity
          style={[
            styles.actionButton,
            { backgroundColor: palette.actionBg },
            actionDisabled && styles.actionDisabled,
          ]}
          onPress={onAction}
          disabled={actionDisabled}
          activeOpacity={0.8}>
          <Text style={styles.actionText}>{actionLabel}</Text>
        </TouchableOpacity>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  banner: {
    borderWidth: 1,
    borderRadius: Radii.md,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 12,
  },
  title: {
    fontFamily: Fonts.sansBold,
    fontSize: 12.5,
    marginBottom: 2,
  },
  message: {
    fontFamily: Fonts.sansMedium,
    fontSize: 12,
    lineHeight: 17,
  },
  actionButton: {
    alignSelf: 'flex-start',
    marginTop: 8,
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: Radii.sm,
  },
  actionDisabled: {
    opacity: 0.55,
  },
  actionText: {
    fontFamily: Fonts.sansBold,
    fontSize: 11.5,
    color: '#ffffff',
  },
});
