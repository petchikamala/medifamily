import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  Modal,
  StyleSheet,
  TouchableOpacity,
  Animated,
  Linking,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  BellAlertIcon,
  CloseIcon,
  HeartPulseIcon,
  PhoneIcon,
  SosShieldIcon,
} from '@/components/common/SvgIcons';
import { Avatar } from '@/components/common/Avatar';
import { Colors, Fonts, Radii, Shadows } from '@/constants/theme';
import { useSos } from '@/context/SosContext';
import { openEmergencySms, placePhoneCall } from '@/services/sosService';
import { ModalToastHost, useToast } from '@/components/common/Toast';

export function IncomingSosOverlay() {
  const insets = useSafeAreaInsets();
  const { activeIncomingAlert, dismissIncomingAlert, resolveSosEvent } = useSos();
  const { showToast } = useToast();
  const [pulseAnim] = useState(() => new Animated.Value(0));

  useEffect(() => {
    if (!activeIncomingAlert) return;

    pulseAnim.setValue(0);
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 650,
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 0,
          duration: 650,
          useNativeDriver: true,
        }),
      ])
    );
    loop.start();

    return () => {
      loop.stop();
    };
  }, [activeIncomingAlert, pulseAnim]);

  if (!activeIncomingAlert) {
    return null;
  }

  const ringScale = pulseAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 1.28],
  });
  const ringOpacity = pulseAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0.45, 0.08],
  });

  const handleCallBack = async () => {
    if (activeIncomingAlert.phone) {
      const ok = await placePhoneCall(activeIncomingAlert.phone);
      if (!ok) {
        showToast('Could not open phone dialer on this device');
      }
      return;
    }
    await Linking.openURL('tel:108');
  };

  const handleSmsReply = async () => {
    if (!activeIncomingAlert.phone) {
      showToast('No phone number saved for this member');
      return;
    }
    await openEmergencySms(
      [activeIncomingAlert.phone],
      `I received your MediFamily SOS alert and am calling/reaching out right now.`
    );
  };

  const handleResolve = async () => {
    await resolveSosEvent(activeIncomingAlert.id);
    showToast(`Marked ${activeIncomingAlert.memberName}’s SOS as resolved`);
  };

  return (
    <Modal
      visible={Boolean(activeIncomingAlert)}
      animationType="fade"
      transparent
      statusBarTranslucent
      onRequestClose={dismissIncomingAlert}>
      <View
        style={[
          styles.backdrop,
          {
            paddingTop: insets.top + 16,
            paddingBottom: Math.max(insets.bottom, 20),
          },
        ]}>
        <View style={styles.card}>
          {/* Top Alert Strip */}
          <View style={styles.topBanner}>
            <View style={styles.bannerPill}>
              <BellAlertIcon size={13} color="#ffffff" />
              <Text style={styles.bannerPillText}>INCOMING FAMILY SOS</Text>
            </View>
            <TouchableOpacity
              style={styles.closeBtn}
              onPress={dismissIncomingAlert}
              accessibilityLabel="Minimize SOS alert">
              <CloseIcon size={16} color="#ffffff" />
            </TouchableOpacity>
          </View>

          {/* Pulsing Alert Avatar */}
          <View style={styles.pulseCenter}>
            <Animated.View
              style={[
                styles.pulseRing,
                {
                  transform: [{ scale: ringScale }],
                  opacity: ringOpacity,
                },
              ]}
            />
            <View style={styles.avatarBorder}>
              <Avatar
                relation={activeIncomingAlert.relation}
                name={activeIncomingAlert.memberName}
                size={76}
                radius={26}
              />
              <View style={styles.sosBadgeCorner}>
                <SosShieldIcon size={14} color="#ffffff" />
              </View>
            </View>
          </View>

          <Text style={styles.callerName}>
            {activeIncomingAlert.memberName}
          </Text>
          <Text style={styles.callerMeta}>
            {activeIncomingAlert.relation}
            {activeIncomingAlert.phone ? ` · ${activeIncomingAlert.phone}` : ''}
          </Text>

          <View style={styles.messageBox}>
            <Text style={styles.messageText}>{activeIncomingAlert.message}</Text>
          </View>

          {/* Critical Health Snapshot */}
          {(activeIncomingAlert.bloodGroup ||
            activeIncomingAlert.existingDiseases) && (
            <View style={styles.vitalsBox}>
              <View style={styles.vitalsRowHeader}>
                <HeartPulseIcon size={14} color={Colors.alert} />
                <Text style={styles.vitalsTitle}>Medical Snapshot</Text>
              </View>
              <Text style={styles.vitalsText}>
                Blood Group: {activeIncomingAlert.bloodGroup || 'Unknown'} ·
                Conditions: {activeIncomingAlert.existingDiseases || 'None'}
              </Text>
            </View>
          )}

          {/* Immediate Call CTA */}
          <TouchableOpacity
            style={styles.callNowBtn}
            onPress={handleCallBack}
            activeOpacity={0.85}>
            <PhoneIcon size={19} color="#ffffff" />
            <Text style={styles.callNowBtnText}>
              {activeIncomingAlert.phone
                ? `Call ${activeIncomingAlert.memberName} Now`
                : 'Call Emergency 108'}
            </Text>
          </TouchableOpacity>

          <View style={styles.secondaryRow}>
            {Boolean(activeIncomingAlert.phone) && (
              <TouchableOpacity
                style={styles.smsBtn}
                onPress={handleSmsReply}
                activeOpacity={0.8}>
                <Text style={styles.smsBtnText}>Send SMS Reply</Text>
              </TouchableOpacity>
            )}

            <TouchableOpacity
              style={styles.resolveBtn}
              onPress={handleResolve}
              activeOpacity={0.8}>
              <Text style={styles.resolveBtnText}>Mark Safe</Text>
            </TouchableOpacity>
          </View>
        </View>

        <ModalToastHost translucentStatusBar />
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(127, 29, 29, 0.88)',
    justifyContent: 'center',
    paddingHorizontal: 18,
  },
  card: {
    backgroundColor: Colors.paper,
    borderRadius: Radii.xl,
    overflow: 'hidden',
    borderWidth: 2,
    borderColor: '#fecaca',
    paddingBottom: 20,
    ...Shadows.modal,
  },
  topBanner: {
    backgroundColor: Colors.alert,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  bannerPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  bannerPillText: {
    fontFamily: Fonts.sansBold,
    fontSize: 12,
    letterSpacing: 0.7,
    color: '#ffffff',
  },
  closeBtn: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  pulseCenter: {
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 22,
    marginBottom: 14,
  },
  pulseRing: {
    position: 'absolute',
    width: 96,
    height: 96,
    borderRadius: 34,
    backgroundColor: Colors.alert,
  },
  avatarBorder: {
    position: 'relative',
    padding: 3,
    borderRadius: 29,
    backgroundColor: '#ffffff',
    borderWidth: 2,
    borderColor: Colors.alert,
  },
  sosBadgeCorner: {
    position: 'absolute',
    bottom: -4,
    right: -4,
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: Colors.alert,
    borderWidth: 2,
    borderColor: '#ffffff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  callerName: {
    fontFamily: Fonts.serifBold,
    fontSize: 22,
    color: Colors.ink900,
    textAlign: 'center',
    paddingHorizontal: 18,
  },
  callerMeta: {
    fontFamily: Fonts.sansMedium,
    fontSize: 13,
    color: Colors.ink600,
    textAlign: 'center',
    marginTop: 3,
    marginBottom: 14,
  },
  messageBox: {
    marginHorizontal: 18,
    backgroundColor: '#fef2f2',
    borderWidth: 1,
    borderColor: Colors.alertBorder,
    borderRadius: Radii.md,
    padding: 12,
    marginBottom: 12,
  },
  messageText: {
    fontFamily: Fonts.sansMedium,
    fontSize: 13,
    color: '#991b1b',
    lineHeight: 19,
  },
  vitalsBox: {
    marginHorizontal: 18,
    backgroundColor: Colors.sand50,
    borderWidth: 1,
    borderColor: Colors.borderSubtle,
    borderRadius: Radii.md,
    padding: 11,
    marginBottom: 16,
  },
  vitalsRowHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 3,
  },
  vitalsTitle: {
    fontFamily: Fonts.sansBold,
    fontSize: 12,
    color: Colors.ink800,
  },
  vitalsText: {
    fontFamily: Fonts.sans,
    fontSize: 12,
    color: Colors.ink600,
    lineHeight: 17,
  },
  callNowBtn: {
    marginHorizontal: 18,
    backgroundColor: Colors.alert,
    borderRadius: Radii.md,
    paddingVertical: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginBottom: 10,
    ...Shadows.subtle,
  },
  callNowBtnText: {
    fontFamily: Fonts.sansBold,
    fontSize: 15,
    color: '#ffffff',
  },
  secondaryRow: {
    marginHorizontal: 18,
    flexDirection: 'row',
    gap: 10,
  },
  smsBtn: {
    flex: 1,
    backgroundColor: Colors.terracottaSoft,
    borderWidth: 1,
    borderColor: '#fed7aa',
    borderRadius: Radii.md,
    paddingVertical: 11,
    alignItems: 'center',
  },
  smsBtnText: {
    fontFamily: Fonts.sansBold,
    fontSize: 13,
    color: Colors.terracotta,
  },
  resolveBtn: {
    flex: 1,
    backgroundColor: Colors.emeraldSoft,
    borderWidth: 1,
    borderColor: Colors.emeraldBorder,
    borderRadius: Radii.md,
    paddingVertical: 11,
    alignItems: 'center',
  },
  resolveBtnText: {
    fontFamily: Fonts.sansBold,
    fontSize: 13,
    color: Colors.emerald,
  },
});
