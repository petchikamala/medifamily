import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  Animated,
  Modal,
  PanResponder,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  TouchableWithoutFeedback,
  useWindowDimensions,
  View,
  KeyboardAvoidingView,
} from 'react-native';
import { router, useSegments } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  BellAlertIcon,
  CloseIcon,
  PhoneIcon,
  SosShieldIcon,
} from '@/components/common/SvgIcons';
import { Avatar } from '@/components/common/Avatar';
import { Colors, Fonts, Radii, Shadows } from '@/constants/theme';
import { useHealthChat } from '@/context/HealthChatContext';
import { useSos } from '@/context/SosContext';
import { FamilyMember } from '@/types';
import { placePhoneCall } from '@/services/sosService';
import { ModalToastHost, useToast } from '@/components/common/Toast';
import { SosHowItWorksModal } from '@/components/sos/SosHowItWorksModal';

const QUICK_NOTES = [
  'Need urgent help',
  'Medical emergency',
  'Chest pain / dizziness',
  'Fell & injured',
];

export function SosSheetModal() {
  const { sosSheetVisible, preselectedMemberIndex, closeSosSheet } = useSos();

  const sheetKey = sosSheetVisible
    ? `sos_open_${preselectedMemberIndex ?? 'all'}`
    : 'sos_closed';

  return (
    <Modal
      visible={sosSheetVisible}
      animationType="slide"
      transparent
      statusBarTranslucent
      onRequestClose={closeSosSheet}>
      {sosSheetVisible ? <SosSheetContent key={sheetKey} /> : null}
    </Modal>
  );
}

function SosSheetContent() {
  const { height: windowHeight } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const segments = useSegments();
  const { members } = useHealthChat();
  const {
    preselectedMemberIndex,
    closeSosSheet,
    triggerOutgoingSos,
  } = useSos();
  const { showToast } = useToast();

  // Family members excluding "You" at index 0
  const familyContacts = useMemo(() => members.slice(1), [members]);

  const initialTarget: 'all' | number =
    typeof preselectedMemberIndex === 'number' &&
    preselectedMemberIndex >= 1 &&
    preselectedMemberIndex - 1 < familyContacts.length
      ? preselectedMemberIndex - 1
      : 'all';

  // 'all' or index inside familyContacts
  const [selectedTarget, setSelectedTarget] = useState<'all' | number>(
    initialTarget
  );
  const [customNote, setCustomNote] = useState('');
  const [countdown, setCountdown] = useState<number | null>(null);
  const [isDispatching, setIsDispatching] = useState(false);
  const [howItWorksVisible, setHowItWorksVisible] = useState(false);

  const [translateY] = useState(() => new Animated.Value(0));

  const [handlePanResponder, headerPanResponder] = useMemo(() => {
    const handleRelease = (dy: number, vy: number) => {
      if (dy > 75 || vy > 0.55) {
        Animated.timing(translateY, {
          toValue: 680,
          duration: 180,
          useNativeDriver: true,
        }).start(() => {
          closeSosSheet();
        });
      } else {
        Animated.spring(translateY, {
          toValue: 0,
          useNativeDriver: true,
          bounciness: 4,
        }).start();
      }
    };

    const createDismissResponder = (captureOnStart: boolean, thresholdDy: number) =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => captureOnStart,
        onMoveShouldSetPanResponder: (_, gestureState) =>
          gestureState.dy > thresholdDy &&
          Math.abs(gestureState.dy) > Math.abs(gestureState.dx) * 1.1,
        onPanResponderMove: (_, gestureState) => {
          if (gestureState.dy > 0) {
            translateY.setValue(gestureState.dy);
          }
        },
        onPanResponderRelease: (_, gestureState) =>
          handleRelease(gestureState.dy, gestureState.vy),
        onPanResponderTerminate: (_, gestureState) =>
          handleRelease(gestureState.dy, gestureState.vy),
      });

    return [
      createDismissResponder(true, 3),
      createDismissResponder(false, 6),
    ];
  }, [closeSosSheet, translateY]);

  const selectedTargets: FamilyMember[] = useMemo(
    () =>
      selectedTarget === 'all'
        ? familyContacts
        : familyContacts[selectedTarget]
          ? [familyContacts[selectedTarget]]
          : [],
    [familyContacts, selectedTarget]
  );

  const contactsWithPhone = selectedTargets.filter(m => Boolean(m.phone?.trim()));

  const executeOutgoingSos = useCallback(async () => {
    if (isDispatching) return;
    setIsDispatching(true);
    setCountdown(null);
    try {
      const event = await triggerOutgoingSos({
        targets: selectedTargets,
        callPrimaryTarget: false,
        sendSmsFallback: false,
        customNote: customNote.trim(),
      });
      closeSosSheet();
      const currentSegments = segments as string[];
      if (
        currentSegments.includes('profile') ||
        currentSegments[0] !== '(app)'
      ) {
        router.replace('/' as any);
      }
      showToast(`SOS alert sent to ${event.memberName}`);
    } finally {
      setIsDispatching(false);
    }
  }, [
    closeSosSheet,
    customNote,
    isDispatching,
    segments,
    selectedTargets,
    showToast,
    triggerOutgoingSos,
  ]);

  useEffect(() => {
    if (countdown === null) return;
    const timer = setTimeout(() => {
      if (countdown <= 1) {
        executeOutgoingSos();
      } else {
        setCountdown(countdown - 1);
      }
    }, 1000);
    return () => clearTimeout(timer);
  }, [countdown, executeOutgoingSos]);

  const handleStartCountdown = () => {
    if (familyContacts.length === 0) {
      showToast('Add a family member first in My Profile → Family Members');
      return;
    }
    setCountdown(3);
  };

  const handleCancelCountdown = () => {
    setCountdown(null);
    showToast('SOS countdown cancelled');
  };

  const handleDirectCall = async () => {
    const primaryPhone = contactsWithPhone[0]?.phone || '108';
    const ok = await placePhoneCall(primaryPhone);
    if (!ok) {
      showToast('Could not open phone dialer on this device');
    }
  };

  const handleGoToFamilyTab = () => {
    closeSosSheet();
    router.push('/(app)/profile?tab=family' as any);
  };

  const maxSheetHeight = Math.round(windowHeight * 0.85);
  const bottomInset =
    Platform.OS === 'android'
      ? Math.max(insets.bottom, 44)
      : Math.max(insets.bottom, 16);

  return (
    <View style={styles.overlay}>
      <KeyboardAvoidingView
        style={styles.overlay}
        pointerEvents={howItWorksVisible ? 'none' : 'auto'}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <TouchableWithoutFeedback onPress={closeSosSheet}>
          <View style={styles.scrim} />
        </TouchableWithoutFeedback>

      <Animated.View
        style={[
          styles.sheet,
          { maxHeight: maxSheetHeight, paddingBottom: bottomInset },
          { transform: [{ translateY }] },
        ]}>
        {/* Top Drag Handle */}
        <View style={styles.handleRow} {...handlePanResponder.panHandlers}>
          <View style={styles.handleBar} />
        </View>

        {/* Clean 2-Tier Editorial Header */}
        <View style={styles.header} {...headerPanResponder.panHandlers}>
          <View style={styles.headerTopRow}>
            <Text style={styles.headerEyebrow}>FAMILY SAFETY</Text>

            <View style={styles.headerRight}>
              <TouchableOpacity
                style={styles.howItWorksBtn}
                onPress={() => setHowItWorksVisible(true)}
                activeOpacity={0.8}
                accessibilityRole="button"
                accessibilityLabel="How Emergency SOS works">
                <Text style={styles.howItWorksBtnText}>How it works</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.closeBtn}
                onPress={closeSosSheet}
                accessibilityLabel="Close SOS sheet">
                <CloseIcon size={16} color={Colors.ink800} />
              </TouchableOpacity>
            </View>
          </View>

          <View style={styles.headerTitleRow}>
            <View style={styles.sosBadgeIcon}>
              <SosShieldIcon size={18} color="#ffffff" />
            </View>
            <Text style={styles.headerTitle} numberOfLines={1}>
              Emergency SOS
            </Text>
          </View>
        </View>

        <ScrollView
          style={styles.scrollCompact}
          contentContainerStyle={styles.scrollContent}
          scrollEnabled={!howItWorksVisible}
          nestedScrollEnabled
          keyboardShouldPersistTaps="handled"
          persistentScrollbar
          showsVerticalScrollIndicator>
          {countdown !== null ? (
            <View style={styles.countdownCard}>
              <Text style={styles.countdownEyebrow}>
                SENDING EMERGENCY SOS IN
              </Text>
              <View style={styles.countdownCircle}>
                <Text style={styles.countdownDigit}>{countdown}</Text>
              </View>
              <Text style={styles.countdownTarget}>
                Alerting{' '}
                {selectedTarget === 'all'
                  ? `All Family (${familyContacts.length})`
                  : selectedTargets[0]?.n || 'Family'}
              </Text>
              <View style={styles.countdownActions}>
                <TouchableOpacity
                  style={styles.cancelCountdownBtn}
                  onPress={handleCancelCountdown}
                  activeOpacity={0.85}>
                  <Text style={styles.cancelCountdownText}>Cancel SOS</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.sendNowBtn}
                  onPress={executeOutgoingSos}
                  activeOpacity={0.85}>
                  <Text style={styles.sendNowText}>Send Now</Text>
                </TouchableOpacity>
              </View>
            </View>
          ) : (
            <>
              {/* Section 1: Recipients Card */}
              <View style={styles.sectionBlock}>
                <View style={styles.sectionHeaderRow}>
                  <Text style={styles.sectionEyebrow}>ALERT RECIPIENTS</Text>
                  <TouchableOpacity onPress={handleGoToFamilyTab}>
                    <Text style={styles.editNumbersLink}>
                      {familyContacts.length === 0 ? '+ Add Members' : 'Edit'}
                    </Text>
                  </TouchableOpacity>
                </View>

                {familyContacts.length === 0 ? (
                  <TouchableOpacity
                    style={styles.emptyFamilySosCard}
                    onPress={handleGoToFamilyTab}
                    activeOpacity={0.82}>
                    <View style={styles.allIconCircle}>
                      <BellAlertIcon size={18} color={Colors.terracotta} />
                    </View>
                    <View style={styles.targetInfo}>
                      <Text style={styles.targetName}>
                        No family members added yet
                      </Text>
                      <Text style={styles.targetSub}>
                        Tap to add a family contact, or use Direct Call 108 below.
                      </Text>
                    </View>
                  </TouchableOpacity>
                ) : (
                  <View style={styles.groupedCard}>
                    <TouchableOpacity
                      style={[
                        styles.targetRow,
                        selectedTarget === 'all' && styles.targetRowActive,
                      ]}
                      onPress={() => setSelectedTarget('all')}
                      activeOpacity={0.8}>
                      <View style={styles.allIconCircle}>
                        <BellAlertIcon size={18} color={Colors.terracotta} />
                      </View>
                      <View style={styles.targetInfo}>
                        <Text style={styles.targetName} numberOfLines={1}>
                          All Family Members ({familyContacts.length})
                        </Text>
                        <Text style={styles.targetSub}>
                          {contactsWithPhone.length > 0 && selectedTarget === 'all'
                            ? `${contactsWithPhone.length} with saved phone number`
                            : 'Alerts all added family contacts'}
                        </Text>
                      </View>
                      <View
                        style={[
                          styles.radioDot,
                          selectedTarget === 'all' && styles.radioDotActive,
                        ]}
                      />
                    </TouchableOpacity>

                    {familyContacts.map((member, idx) => {
                      const active = selectedTarget === idx;
                      return (
                        <React.Fragment key={`${member.n}_${idx}`}>
                          <View style={styles.rowDivider} />
                          <TouchableOpacity
                            style={[
                              styles.targetRow,
                              active && styles.targetRowActive,
                            ]}
                            onPress={() => setSelectedTarget(idx)}
                            activeOpacity={0.8}>
                            <Avatar
                              relation={member.r}
                              name={member.n}
                              photoUrl={member.photo}
                              size={38}
                              radius={19}
                            />
                            <View style={styles.targetInfo}>
                              <Text style={styles.targetName}>
                                {member.n} · {member.r}
                              </Text>
                              <Text style={styles.targetSub}>
                                {member.phone
                                  ? member.phone
                                  : 'No phone number added'}
                              </Text>
                            </View>
                            <View
                              style={[
                                styles.radioDot,
                                active && styles.radioDotActive,
                              ]}
                            />
                          </TouchableOpacity>
                        </React.Fragment>
                      );
                    })}
                  </View>
                )}
              </View>

              {/* Section 2: Emergency Note & Quick Tags */}
              <View style={styles.sectionBlock}>
                <Text style={styles.sectionEyebrow}>
                  EMERGENCY NOTE (OPTIONAL)
                </Text>

                <View style={styles.noteCard}>
                  <View style={styles.chipsWrap}>
                    {QUICK_NOTES.map(note => {
                      const chosen = customNote === note;
                      return (
                        <TouchableOpacity
                          key={note}
                          style={[
                            styles.noteChip,
                            chosen && styles.noteChipActive,
                          ]}
                          onPress={() => setCustomNote(chosen ? '' : note)}
                          activeOpacity={0.8}>
                          <Text
                            style={[
                              styles.noteChipText,
                              chosen && styles.noteChipTextActive,
                            ]}>
                            {note}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>

                  <TextInput
                    style={styles.noteInput}
                    placeholder="Add location, symptoms, or custom note..."
                    placeholderTextColor={Colors.ink400}
                    value={customNote}
                    onChangeText={setCustomNote}
                  />
                </View>
              </View>

              {/* Section 3: Cohesive Emergency Actions */}
              <View style={styles.sectionBlockLast}>
                <Text style={styles.sectionEyebrow}>EMERGENCY ACTIONS</Text>
                <View style={styles.actionsCard}>
                  <TouchableOpacity
                    style={styles.triggerSosBtn}
                    onPress={handleStartCountdown}
                    activeOpacity={0.85}>
                    <SosShieldIcon size={18} color="#ffffff" />
                    <Text style={styles.triggerSosBtnText}>
                      Trigger SOS (3s Countdown)
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={styles.callDirectBtn}
                    onPress={handleDirectCall}
                    activeOpacity={0.8}>
                    <PhoneIcon size={15} color={Colors.terracotta} />
                    <Text style={styles.callDirectBtnText} numberOfLines={1}>
                      {contactsWithPhone[0]?.phone
                        ? `Call ${contactsWithPhone[0].n} (${contactsWithPhone[0].phone})`
                        : 'Call Emergency 108 Directly'}
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>
            </>
          )}
        </ScrollView>
      </Animated.View>

      </KeyboardAvoidingView>

      {/* How It Works Swipe-Down Popup */}
      <SosHowItWorksModal
        visible={howItWorksVisible}
        onClose={() => setHowItWorksVisible(false)}
      />

      <ModalToastHost />
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  scrim: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: 'rgba(28, 25, 23, 0.5)',
  },
  sheet: {
    backgroundColor: '#f7f3ed',
    borderTopLeftRadius: Radii.xl,
    borderTopRightRadius: Radii.xl,
    overflow: 'hidden',
    ...Shadows.modal,
  },
  sheetCompact: {
    maxHeight: '85%',
  },
  handleRow: {
    alignItems: 'center',
    paddingTop: 12,
    paddingBottom: 6,
    backgroundColor: Colors.paper,
  },
  handleBar: {
    width: 44,
    height: 4.5,
    borderRadius: 2.5,
    backgroundColor: Colors.sand300,
  },
  header: {
    backgroundColor: Colors.paper,
    paddingHorizontal: 20,
    paddingTop: 4,
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderLight,
    gap: 10,
  },
  headerTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  headerEyebrow: {
    fontFamily: Fonts.sansBold,
    fontSize: 11,
    letterSpacing: 1,
    color: Colors.terracotta,
  },
  headerTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
  },
  sosBadgeIcon: {
    width: 36,
    height: 36,
    borderRadius: 11,
    backgroundColor: Colors.terracotta,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontFamily: Fonts.serifBold,
    fontSize: 22,
    lineHeight: 28,
    letterSpacing: -0.3,
    color: Colors.ink900,
    flex: 1,
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  howItWorksBtn: {
    backgroundColor: Colors.terracottaSoft,
    borderWidth: 1,
    borderColor: '#fed7aa',
    borderRadius: Radii.full,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  howItWorksBtnText: {
    fontFamily: Fonts.sansBold,
    fontSize: 11,
    color: Colors.terracottaDark,
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: Colors.sand100,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scroll: {
    flex: 1,
  },
  scrollCompact: {
    flexGrow: 0,
    flexShrink: 1,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 18,
    paddingBottom: 18,
  },
  sectionBlock: {
    marginBottom: 20,
  },
  sectionBlockLast: {
    marginBottom: 0,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  sectionEyebrow: {
    fontFamily: Fonts.sansBold,
    fontSize: 11,
    letterSpacing: 0.8,
    color: Colors.ink500,
    marginBottom: 8,
  },
  editNumbersLink: {
    fontFamily: Fonts.sansBold,
    fontSize: 12,
    color: Colors.terracotta,
    marginBottom: 8,
  },
  groupedCard: {
    backgroundColor: Colors.paper,
    borderWidth: 1,
    borderColor: Colors.borderLight,
    borderRadius: Radii.lg,
    overflow: 'hidden',
    ...Shadows.subtle,
  },
  targetRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 14,
    paddingVertical: 13,
  },
  targetRowActive: {
    backgroundColor: Colors.terracottaSoft,
  },
  rowDivider: {
    height: 1,
    backgroundColor: Colors.borderLight,
    marginHorizontal: 14,
  },
  allIconCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: Colors.terracottaSoft,
    borderWidth: 1,
    borderColor: '#fed7aa',
    alignItems: 'center',
    justifyContent: 'center',
  },
  targetInfo: {
    flex: 1,
  },
  targetName: {
    fontFamily: Fonts.sansBold,
    fontSize: 13.5,
    color: Colors.ink900,
  },
  targetSub: {
    fontFamily: Fonts.sans,
    fontSize: 11.5,
    color: Colors.ink500,
    marginTop: 2,
  },
  radioDot: {
    width: 19,
    height: 19,
    borderRadius: 9.5,
    borderWidth: 2,
    borderColor: Colors.sand300,
    backgroundColor: Colors.paper,
  },
  radioDotActive: {
    borderWidth: 5.5,
    borderColor: Colors.terracotta,
    backgroundColor: '#ffffff',
  },
  noteCard: {
    backgroundColor: Colors.paper,
    borderWidth: 1,
    borderColor: Colors.borderLight,
    borderRadius: Radii.lg,
    padding: 14,
    ...Shadows.subtle,
  },
  chipsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 12,
  },
  noteChip: {
    backgroundColor: Colors.sand50,
    borderWidth: 1,
    borderColor: Colors.borderSubtle,
    borderRadius: Radii.full,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  noteChipActive: {
    backgroundColor: Colors.terracottaSoft,
    borderColor: Colors.terracotta,
  },
  noteChipText: {
    fontFamily: Fonts.sansMedium,
    fontSize: 12,
    color: Colors.ink600,
  },
  noteChipTextActive: {
    fontFamily: Fonts.sansBold,
    color: Colors.terracottaDark,
  },
  noteInput: {
    backgroundColor: Colors.sand50,
    borderWidth: 1,
    borderColor: Colors.borderSubtle,
    borderRadius: Radii.md,
    paddingHorizontal: 13,
    paddingVertical: 11,
    fontFamily: Fonts.sans,
    fontSize: 13.5,
    color: Colors.ink900,
  },
  actionsCard: {
    backgroundColor: Colors.paper,
    borderWidth: 1,
    borderColor: Colors.borderLight,
    borderRadius: Radii.lg,
    padding: 14,
    gap: 10,
    ...Shadows.subtle,
  },
  triggerSosBtn: {
    backgroundColor: Colors.terracotta,
    borderRadius: Radii.md,
    paddingVertical: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    ...Shadows.subtle,
  },
  triggerSosBtnText: {
    fontFamily: Fonts.sansBold,
    fontSize: 15,
    color: '#ffffff',
  },
  callDirectBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 12,
    borderRadius: Radii.md,
    borderWidth: 1.5,
    borderColor: '#fed7aa',
    backgroundColor: Colors.terracottaSoft,
  },
  callDirectBtnText: {
    fontFamily: Fonts.sansBold,
    fontSize: 13,
    color: Colors.terracotta,
  },
  countdownCard: {
    backgroundColor: Colors.terracottaSoft,
    borderWidth: 2,
    borderColor: Colors.terracotta,
    borderRadius: Radii.xl,
    padding: 24,
    alignItems: 'center',
    marginVertical: 10,
  },
  countdownEyebrow: {
    fontFamily: Fonts.sansBold,
    fontSize: 11.5,
    letterSpacing: 0.7,
    color: Colors.terracottaDark,
    marginBottom: 16,
  },
  countdownCircle: {
    width: 82,
    height: 82,
    borderRadius: 41,
    backgroundColor: Colors.terracotta,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  countdownDigit: {
    fontFamily: Fonts.serifBold,
    fontSize: 34,
    color: '#ffffff',
  },
  countdownTarget: {
    fontFamily: Fonts.sansSemiBold,
    fontSize: 14,
    color: Colors.ink900,
    marginBottom: 20,
  },
  countdownActions: {
    flexDirection: 'row',
    gap: 12,
    width: '100%',
  },
  cancelCountdownBtn: {
    flex: 1,
    backgroundColor: Colors.paper,
    borderWidth: 1.5,
    borderColor: Colors.borderSubtle,
    borderRadius: Radii.md,
    paddingVertical: 12,
    alignItems: 'center',
  },
  cancelCountdownText: {
    fontFamily: Fonts.sansBold,
    fontSize: 13.5,
    color: Colors.ink800,
  },
  sendNowBtn: {
    flex: 1,
    backgroundColor: Colors.terracotta,
    borderRadius: Radii.md,
    paddingVertical: 12,
    alignItems: 'center',
  },
  sendNowText: {
    fontFamily: Fonts.sansBold,
    fontSize: 13.5,
    color: '#ffffff',
  },
  emptyFamilySosCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: Colors.paper,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: '#fed7aa',
    borderRadius: Radii.lg,
    padding: 16,
  },
});
