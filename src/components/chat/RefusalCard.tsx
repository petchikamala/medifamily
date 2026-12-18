import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { AiLogoAvatar } from '@/components/common/Avatar';
import { BanIcon, VerifiedStarIcon } from '@/components/common/SvgIcons';
import { Colors, Fonts, Radii, Shadows } from '@/constants/theme';
import { useHealthChat } from '@/context/HealthChatContext';

interface RefusalCardProps {
  refusalText?: string;
  suggestedQuestions?: string[];
}

const DEFAULT_SUGGESTIONS = [
  'Exercise after a sports knee injury',
  'Healthy balanced family diet plan',
];

export function RefusalCard({
  refusalText = 'I am strictly programmed to answer health, medical symptoms, medication dosage, and family wellness inquiries. Non-health questions are safely declined.',
  suggestedQuestions = DEFAULT_SUGGESTIONS,
}: RefusalCardProps) {
  const { sendMessage } = useHealthChat();

  return (
    <View style={styles.container}>
      <View style={styles.doctorMiniWrap}>
        <AiLogoAvatar size={32} />
        <View style={styles.verifiedDot}>
          <VerifiedStarIcon size={7} color="#c2410c" />
        </View>
      </View>

      <View style={styles.card}>
        <View style={styles.badgeRow}>
          <View style={styles.badge}>
            <BanIcon size={12} color={Colors.alert} />
            <Text style={styles.badgeText}>Outside Medical Scope</Text>
          </View>
        </View>

        <Text style={styles.descriptionText}>{refusalText}</Text>

        <Text style={styles.sugTitle}>Try asking about instead:</Text>
        <View style={styles.sugList}>
          {suggestedQuestions.map((sug, i) => (
            <TouchableOpacity
              key={i}
              style={styles.sugButton}
              onPress={() => sendMessage(sug)}
              activeOpacity={0.75}>
              <Text style={styles.sugButtonText}>{sug}</Text>
            </TouchableOpacity>
          ))}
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
    marginVertical: 8,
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
  card: {
    flex: 1,
    backgroundColor: Colors.paper,
    borderWidth: 1.5,
    borderColor: Colors.alertBorder,
    borderStyle: 'dashed',
    borderRadius: Radii.lg,
    borderBottomLeftRadius: 4,
    padding: 14,
    ...Shadows.subtle,
  },
  badgeRow: {
    marginBottom: 8,
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Colors.alertSoft,
    borderWidth: 1,
    borderColor: Colors.alertBorder,
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: Radii.full,
    alignSelf: 'flex-start',
  },
  badgeText: {
    fontFamily: Fonts.sansBold,
    fontSize: 11,
    color: Colors.alert,
  },
  descriptionText: {
    fontFamily: Fonts.sans,
    fontSize: 13.5,
    color: Colors.ink800,
    lineHeight: 19,
    marginBottom: 12,
  },
  sugTitle: {
    fontFamily: Fonts.sansBold,
    fontSize: 11.5,
    color: Colors.ink500,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 8,
  },
  sugList: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  sugButton: {
    backgroundColor: Colors.terracottaSoft,
    borderWidth: 1,
    borderColor: '#fed7aa',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: Radii.full,
  },
  sugButtonText: {
    fontFamily: Fonts.sansSemiBold,
    fontSize: 12,
    color: Colors.terracotta,
  },
});
