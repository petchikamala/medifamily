import { AiLogoAvatar } from '@/components/common/Avatar';
import {
  CheckIcon,
  CopyIcon,
  FollowUpChatIcon,
  VerifiedStarIcon,
  WarningTriangleIcon,
} from '@/components/common/SvgIcons';
import { useToast } from '@/components/common/Toast';
import { Colors, Fonts, Radii, Shadows } from '@/constants/theme';
import { useHealthChat } from '@/context/HealthChatContext';
import { Message } from '@/types';
import * as Clipboard from 'expo-clipboard';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';

interface ClinicalResponseCardProps {
  message: Message;
}

export function ClinicalResponseCard({ message }: ClinicalResponseCardProps) {
  const { showToast } = useToast();
  const { sendMessage } = useHealthChat();
  const data = message.clinicalData;

  const handleCopySummary = async () => {
    if (!data) return;
    const textToCopy = [
      data.lead,
      'Recommended Steps:',
      ...data.steps.map(s => `• ${s}`),
      'Immediate Red Flags:',
      data.redFlags,
    ].join('\n');

    await Clipboard.setStringAsync(textToCopy);
    showToast('Clinical advice summary copied to clipboard!');
  };

  const handleAskFollowUp = () => {
    sendMessage('Can you explain the warning signs and next steps in more detail?');
  };

  if (!data) {
    return (
      <View style={styles.container}>
        <View style={styles.doctorMiniWrap}>
          <AiLogoAvatar size={32} />
          <View style={styles.verifiedDot}>
            <VerifiedStarIcon size={7} color="#c2410c" />
          </View>
        </View>
        <View style={styles.bubble}>
          <Text style={[styles.leadText, { marginBottom: 0 }]}>{message.h || 'Clinical advice recorded.'}</Text>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.doctorMiniWrap}>
        <AiLogoAvatar size={32} />
        <View style={styles.verifiedDot}>
          <VerifiedStarIcon size={7} color="#c2410c" />
        </View>
      </View>

      <View style={styles.bubble}>
        {/* Intro Lead */}
        <Text style={styles.leadText}>{data.lead}</Text>

        {/* Recommended Clinical Care Steps */}
        <View style={styles.stepsCard}>
          <View style={styles.stepsHeader}>
            <CheckIcon size={14} color={Colors.terracotta} strokeWidth={2.8} />
            <Text style={styles.stepsTitle}>Recommended Clinical Care Steps:</Text>
          </View>

          {data.steps.map((step, idx) => (
            <View key={idx} style={styles.stepRow}>
              <View style={styles.checkCircle}>
                <CheckIcon size={10} color={Colors.emerald} strokeWidth={3} />
              </View>
              <Text style={styles.stepText}>{step}</Text>
            </View>
          ))}
        </View>

        {/* Red Flags Warning Box */}
        <View style={styles.redFlagsBox}>
          <View style={styles.redFlagsHeader}>
            <WarningTriangleIcon size={15} color="#b45309" />
            <Text style={styles.redFlagsTitle}>Immediate Clinical Red Flags (See Doctor If):</Text>
          </View>
          <Text style={styles.redFlagsText}>{data.redFlags}</Text>
        </View>

        {/* Action Buttons */}
        <View style={styles.actionsRow}>
          <TouchableOpacity
            style={styles.actionPill}
            onPress={handleCopySummary}
            activeOpacity={0.75}>
            <CopyIcon size={12} color={Colors.ink600} />
            <Text style={styles.actionPillText}>Copy Summary</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.actionPill}
            onPress={handleAskFollowUp}
            activeOpacity={0.75}>
            <FollowUpChatIcon size={12} color={Colors.ink600} />
            <Text style={styles.actionPillText}>Ask Follow-up</Text>
          </TouchableOpacity>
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
  bubble: {
    flex: 1,
    backgroundColor: Colors.paper,
    borderWidth: 1,
    borderColor: Colors.borderLight,
    borderRadius: Radii.lg,
    borderBottomLeftRadius: 4,
    padding: 14,
    ...Shadows.card,
  },
  leadText: {
    fontFamily: Fonts.sansMedium,
    fontSize: 14,
    color: Colors.ink900,
    lineHeight: 20,
    marginBottom: 10,
  },
  stepsCard: {
    backgroundColor: Colors.sand50,
    borderWidth: 1,
    borderColor: Colors.borderLight,
    borderRadius: Radii.md,
    padding: 12,
    marginVertical: 6,
  },
  stepsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 8,
  },
  stepsTitle: {
    fontFamily: Fonts.sansBold,
    fontSize: 12,
    color: Colors.terracottaDark,
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  stepRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    marginVertical: 3,
  },
  checkCircle: {
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: Colors.emeraldSoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  stepText: {
    flex: 1,
    fontFamily: Fonts.sans,
    fontSize: 13,
    color: Colors.ink800,
    lineHeight: 18,
  },
  redFlagsBox: {
    backgroundColor: Colors.honeySoft,
    borderLeftWidth: 3.5,
    borderLeftColor: Colors.honey,
    borderRadius: Radii.sm,
    padding: 10,
    marginTop: 8,
    marginBottom: 12,
  },
  redFlagsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 4,
  },
  redFlagsTitle: {
    fontFamily: Fonts.sansBold,
    fontSize: 12,
    color: '#92400e',
  },
  redFlagsText: {
    fontFamily: Fonts.sans,
    fontSize: 12.5,
    color: '#78350f',
    lineHeight: 17,
  },
  actionsRow: {
    flexDirection: 'row',
    gap: 8,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: Colors.borderLight,
  },
  actionPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: Colors.sand50,
    borderWidth: 1,
    borderColor: Colors.borderSubtle,
    borderRadius: Radii.full,
    paddingHorizontal: 11,
    paddingVertical: 6,
  },
  actionPillText: {
    fontFamily: Fonts.sansSemiBold,
    fontSize: 11.5,
    color: Colors.ink800,
  },
});
