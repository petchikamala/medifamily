import React, { useState, useRef, useEffect, useMemo, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Keyboard,
  LayoutChangeEvent,
  Dimensions,
  Platform,
} from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '@/context/AuthContext';
import { useHealthChat } from '@/context/HealthChatContext';
import { Avatar } from '@/components/common/Avatar';
import {
  MedicalLogo,
  MenuIcon,
  PhoneIcon,
  PlayIcon,
  SosShieldIcon,
  UserIcon,
} from '@/components/common/SvgIcons';
import { placePhoneCall } from '@/services/sosService';
import { Colors, Fonts, Radii, Shadows } from '@/constants/theme';
import { MessageBubble } from '@/components/chat/MessageBubble';
import { ClinicalResponseCard } from '@/components/chat/ClinicalResponseCard';
import { RefusalCard } from '@/components/chat/RefusalCard';
import { TypingIndicator } from '@/components/chat/TypingIndicator';
import { ChatInputBar } from '@/components/chat/ChatInputBar';
import { ChatSidebarDrawer } from '@/components/modals/ChatSidebarDrawer';
import { AttachmentSheet } from '@/components/modals/AttachmentSheet';
import { ShimmerSosButton } from '@/components/sos/ShimmerSosButton';
import { MeasurableViewRef, useTour } from '@/context/TourContext';
import { useSos } from '@/context/SosContext';
import { useUploads } from '@/context/UploadsContext';
import { Attachment, Message } from '@/types';
import { useToast } from '@/components/common/Toast';

export default function ChatScreen() {
  const insets = useSafeAreaInsets();
  const { user, isNewUser, completeTour } = useAuth();
  const {
    currentChat,
    startNewChat,
    isAiTyping,
  } = useHealthChat();
  const {
    tourActive,
    startTour,
    stopTour,
    registerTarget,
    notifyLayoutChange,
  } = useTour();
  const { openSosSheet, activeOutgoingAlert, dismissOutgoingAlert } = useSos();
  const { queuedChatAttachment, consumeQueuedChatAttachment } = useUploads();
  const { showToast } = useToast();

  const [sidebarVisible, setSidebarVisible] = useState(false);
  const [attachmentSheetVisible, setAttachmentSheetVisible] = useState(false);
  const [pendingAttachment, setPendingAttachment] = useState<Attachment | null>(null);
  const [keyboardPadding, setKeyboardPadding] = useState(0);

  const initialHeightRef = useRef(0);
  const currentHeightRef = useRef(0);
  const lastKbMetricsRef = useRef<{ height: number; screenY: number } | null>(
    null
  );

  const computeKeyboardPadding = useCallback(
    (kbHeight: number, kbScreenY: number, rootHeight: number) => {
      if (kbHeight <= 0) return 0;
      const shrankBy = Math.max(0, initialHeightRef.current - rootHeight);
      const baseLift = Math.max(0, kbHeight - shrankBy);

      if (Platform.OS !== 'android') {
        return baseLift;
      }

      // On Android edge-to-edge (e.g. Expo Go with 3-button navigation bar),
      // Keyboard height may exclude the bottom nav bar while the root View
      // spans behind it. Add that missing bottom gap safely.
      const screenH = Dimensions.get('screen').height;
      const kbBottom = kbScreenY + kbHeight;
      const windowBottomGap =
        kbScreenY > 0 && screenH > kbBottom ? screenH - kbBottom : 0;

      let missingNavGap = 0;
      if (shrankBy < 24) {
        if (windowBottomGap > 4) {
          missingNavGap = Math.max(
            insets.bottom,
            Math.min(windowBottomGap, 72)
          );
        } else if (kbScreenY <= 0) {
          missingNavGap = insets.bottom;
        }
      }

      return baseLift + missingNavGap;
    },
    [insets.bottom]
  );

  const effectivePendingAttachment = pendingAttachment ?? queuedChatAttachment;

  const handleClearPendingAttachment = () => {
    setPendingAttachment(null);
    consumeQueuedChatAttachment();
  };

  const inputRowRef = useRef<MeasurableViewRef>(null);
  const scrollViewRef = useRef<React.ElementRef<typeof ScrollView>>(null);
  const msgLayoutsRef = useRef<Record<string, { y: number; height: number }>>({});
  const messagesListTopRef = useRef(0);
  const scrollViewportHeightRef = useRef(0);
  const lastAnchoredTurnRef = useRef<string | null>(null);

  const firstName = user.name?.trim() ? user.name.trim().split(' ')[0] : 'there';

  const scrollChatForTurn = useCallback(
    (msgs: Message[], animated: boolean) => {
      if (msgs.length === 0) return;

      let lastUserIdx = -1;
      for (let i = msgs.length - 1; i >= 0; i--) {
        if (msgs[i].r === 'me') {
          lastUserIdx = i;
          break;
        }
      }

      if (lastUserIdx < 0) {
        scrollViewRef.current?.scrollTo({ y: 0, animated });
        return;
      }

      const userMsg = msgs[lastUserIdx];
      const userKey = String(userMsg.id || lastUserIdx);
      const userLayout = msgLayoutsRef.current[userKey];
      const viewportH = scrollViewportHeightRef.current;

      if (!userLayout || viewportH <= 0) {
        if (msgs[msgs.length - 1].r === 'me') {
          scrollViewRef.current?.scrollToEnd({ animated });
        }
        return;
      }

      const lastMsg = msgs[msgs.length - 1];
      const lastKey = String(lastMsg.id || msgs.length - 1);
      const lastLayout = msgLayoutsRef.current[lastKey];
      const listOffset = messagesListTopRef.current;
      const userTop = Math.max(0, listOffset + userLayout.y - 8);

      // If an AI response is present below the user's message:
      // - Keep BOTH visible when they fit together in the viewport
      // - Otherwise anchor the user's message at the top like ChatGPT/Gemini
      //   so long AI replies never push or hide the user's question off-screen
      if (lastMsg.r !== 'me' && lastLayout) {
        const turnBottom = listOffset + lastLayout.y + lastLayout.height + 74;
        const turnSpan = turnBottom - userTop;
        if (turnSpan <= viewportH) {
          const fitY = Math.max(0, turnBottom - viewportH);
          scrollViewRef.current?.scrollTo({ y: Math.min(userTop, fitY), animated });
        } else {
          scrollViewRef.current?.scrollTo({ y: userTop, animated });
        }
        return;
      }

      scrollViewRef.current?.scrollTo({ y: userTop, animated });
    },
    []
  );

  useEffect(() => {
    registerTarget('ask_input', inputRowRef.current);
  }, [registerTarget]);

  useEffect(() => {
    const showEvent =
      Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvent =
      Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';

    const showSub = Keyboard.addListener(showEvent, e => {
      const kbHeight = e.endCoordinates?.height ?? 0;
      const kbScreenY = e.endCoordinates?.screenY ?? 0;
      lastKbMetricsRef.current = { height: kbHeight, screenY: kbScreenY };

      requestAnimationFrame(() => {
        const nextPadding = computeKeyboardPadding(
          kbHeight,
          kbScreenY,
          currentHeightRef.current
        );
        setKeyboardPadding(nextPadding);
        const msgs = currentChat?.msgs ?? [];
        const latestMsg = msgs[msgs.length - 1];
        if (isAiTyping || latestMsg?.r === 'me') {
          setTimeout(() => {
            scrollChatForTurn(msgs, true);
          }, 90);
        }
      });
    });

    const hideSub = Keyboard.addListener(hideEvent, () => {
      lastKbMetricsRef.current = null;
      setKeyboardPadding(0);
    });

    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, [computeKeyboardPadding, currentChat, isAiTyping, scrollChatForTurn]);

  const handleScreenLayout = (e: LayoutChangeEvent) => {
    notifyLayoutChange();
    const h = e.nativeEvent.layout.height;
    currentHeightRef.current = h;
    if (h > initialHeightRef.current) {
      initialHeightRef.current = h;
    }
    if (lastKbMetricsRef.current) {
      setKeyboardPadding(
        computeKeyboardPadding(
          lastKbMetricsRef.current.height,
          lastKbMetricsRef.current.screenY,
          h
        )
      );
    }
  };

  useEffect(() => {
    if (!currentChat || currentChat.msgs.length === 0) {
      lastAnchoredTurnRef.current = null;
      return;
    }

    const msgs = currentChat.msgs;
    const lastMsg = msgs[msgs.length - 1];
    const turnSignature = `${currentChat.id}_${msgs.length}_${lastMsg?.id || ''}_${isAiTyping ? 't' : 'd'}`;
    if (lastAnchoredTurnRef.current === turnSignature) return;
    lastAnchoredTurnRef.current = turnSignature;

    const timer = setTimeout(() => {
      scrollChatForTurn(msgs, true);
    }, 80);
    return () => clearTimeout(timer);
  }, [currentChat, isAiTyping, scrollChatForTurn]);

  const welcomeText = useMemo(() => {
    const userGreetingName = (() => {
      if (user.name?.trim()) {
        return user.name.trim().split(' ')[0];
      }
      if (user.email?.trim()) {
        return user.email.includes('@') ? user.email.split('@')[0] : user.email;
      }
      return '';
    })();

    const h = new Date().getHours();
    const greeting = h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';

    return userGreetingName
      ? `${greeting}, ${userGreetingName}!\nHow can I help you?`
      : `${greeting}!\nHow can I help you?`;
  }, [user.name, user.email]);

  const welcomeAiMessage = useMemo<Message>(
    () => ({
      id: 'initial_welcome_ai',
      r: 'ai',
      h: welcomeText,
    }),
    [welcomeText]
  );

  const handleNewChat = () => {
    startNewChat();
    setPendingAttachment(null);
    showToast('New chat ready');
  };

  const handleDismissTour = async () => {
    await completeTour();
  };

  const handleOpenProfile = () => {
    if (tourActive) {
      stopTour();
    }
    router.push('/(app)/profile' as any);
  };

  return (
    <View
      onLayout={handleScreenLayout}
      style={[styles.screen, { paddingTop: insets.top }]}>
      {/* Google Gemini-Style Header: Sidebar Toggle Left, "Medi AI" Center, User Profile Right */}
      <View style={styles.topHeader}>
        <View
          ref={node => {
            registerTarget('chat_history', node);
          }}
          collapsable={false}>
          <TouchableOpacity
            style={styles.menuIconButton}
            onPress={() => setSidebarVisible(true)}
            activeOpacity={0.8}
            accessibilityRole="button"
            accessibilityLabel="Open navigation menu">
            <MenuIcon size={20} color={Colors.ink800} />
          </TouchableOpacity>
        </View>

        <View style={styles.geminiTitleWrap}>
          <MedicalLogo size={26} color={Colors.terracotta} />
          <Text style={styles.geminiTitleText} numberOfLines={1}>
            Medi AI
          </Text>
        </View>

        <View
          ref={node => {
            registerTarget('go_to_profile', node);
          }}
          collapsable={false}>
          <TouchableOpacity
            style={styles.profileIconButton}
            onPress={handleOpenProfile}
            activeOpacity={0.82}
            accessibilityRole="button"
            accessibilityLabel="Open user profile">
            {user.photo ? (
              <Avatar
                relation="You"
                name={user.name}
                photoUrl={user.photo}
                size={34}
                radius={17}
              />
            ) : (
              <UserIcon size={18} color={Colors.terracotta} />
            )}
          </TouchableOpacity>
        </View>
      </View>

      {/* Keyboard-Adjusted Chat Body, Floating SOS & Multi-Line Input */}
      <View style={[styles.keyboardBody, { paddingBottom: keyboardPadding }]}>
        {/* Active Outgoing SOS Confirmation Banner */}
        {activeOutgoingAlert && (
          <View style={styles.sosSentBanner}>
            <View style={styles.sosSentLeft}>
              <View style={styles.sosSentIconWrap}>
                <SosShieldIcon size={15} color="#ffffff" />
              </View>
              <View style={styles.sosSentTextWrap}>
                <Text style={styles.sosSentTitle} numberOfLines={1}>
                  SOS Sent to {activeOutgoingAlert.memberName}
                </Text>
                <Text style={styles.sosSentSub} numberOfLines={1}>
                  Emergency alert delivered
                </Text>
              </View>
            </View>
            <View style={styles.sosSentActions}>
              <TouchableOpacity
                style={styles.sosSentCallBtn}
                onPress={() =>
                  placePhoneCall(activeOutgoingAlert.phone || '108')
                }
                activeOpacity={0.85}>
                <PhoneIcon size={12} color="#ffffff" />
                <Text style={styles.sosSentCallText}>Call</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.sosSentDismissBtn}
                onPress={dismissOutgoingAlert}
                activeOpacity={0.8}>
                <Text style={styles.sosSentDismissText}>Done</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}

        {/* Main Chat Feed + Floating Right-Side SOS Button */}
        <View style={styles.feedArea}>
          <ScrollView
            ref={scrollViewRef}
            style={styles.feedScrollView}
            contentContainerStyle={styles.feedScrollContent}
            onLayout={e => {
              scrollViewportHeightRef.current = e.nativeEvent.layout.height;
            }}
            keyboardShouldPersistTaps="handled">
        {/* New-User Exclusive Watch Tour Card */}
        {isNewUser && !tourActive && (
          <View style={styles.tourBannerCard}>
            <View style={styles.tourBannerTop}>
              <View style={styles.tourBadge}>
                <PlayIcon size={11} color={Colors.terracotta} />
                <Text style={styles.tourBadgeText}>New User Guide</Text>
              </View>
              <TouchableOpacity
                onPress={handleDismissTour}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                <Text style={styles.tourSkipLink}>Dismiss</Text>
              </TouchableOpacity>
            </View>

            <Text style={styles.tourBannerTitle}>
              Welcome to Medi Family, {firstName}!
            </Text>
            <Text style={styles.tourBannerSub}>
              Take a quick interactive tour to see how Dr. Aarav AI, your Health Vitals, Family Vault, and Lab Report uploads work.
            </Text>

            <View style={styles.tourBannerActions}>
              <TouchableOpacity
                style={styles.watchTourButton}
                onPress={startTour}
                activeOpacity={0.85}>
                <PlayIcon size={13} color="#ffffff" />
                <Text style={styles.watchTourButtonText}>Watch Tour</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.skipTourButton}
                onPress={handleDismissTour}
                activeOpacity={0.8}>
                <Text style={styles.skipTourButtonText}>Skip</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}

        {!currentChat || currentChat.msgs.length === 0 ? (
          <View style={styles.messagesList}>
            <ClinicalResponseCard message={welcomeAiMessage} />
            {isAiTyping && <TypingIndicator />}
          </View>
        ) : (
          <View
            style={styles.messagesList}
            onLayout={e => {
              messagesListTopRef.current = e.nativeEvent.layout.y;
            }}>
            {currentChat.msgs.map((msg, index) => {
              const msgKey = String(msg.id || index);
              return (
                <View
                  key={msgKey}
                  onLayout={e => {
                    const { y, height } = e.nativeEvent.layout;
                    msgLayoutsRef.current[msgKey] = { y, height };
                  }}>
                  {msg.r === 'me' ? (
                    <MessageBubble message={msg} />
                  ) : msg.r === 'refuse' ? (
                    <RefusalCard refusalText={msg.h} />
                  ) : (
                    <ClinicalResponseCard message={msg} />
                  )}
                </View>
              );
            })}

            {isAiTyping && <TypingIndicator />}
          </View>
        )}
          </ScrollView>

          {/* Floating Shimmer SOS Button on Right Side Just Above Input Bar */}
          <View pointerEvents="box-none" style={styles.floatingSosWrap}>
            <ShimmerSosButton onPress={() => openSosSheet()} />
          </View>
        </View>

        {/* Bottom Multi-Line Input Bar */}
        <ChatInputBar
          onOpenAttachmentSheet={() => setAttachmentSheetVisible(true)}
          pendingAttachment={effectivePendingAttachment}
          onClearAttachment={handleClearPendingAttachment}
          inputRowRef={inputRowRef}
        />
      </View>

      {/* Left Slide-Out Navigation Sidebar with Inline History */}
      <ChatSidebarDrawer
        visible={sidebarVisible}
        onClose={() => setSidebarVisible(false)}
        onNewChat={handleNewChat}
        onOpenProfile={handleOpenProfile}
      />

      {/* Attachment Sheet Modal */}
      <AttachmentSheet
        visible={attachmentSheetVisible}
        onClose={() => setAttachmentSheetVisible(false)}
        onAttachmentSelected={att => setPendingAttachment(att)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#f7f3ed',
  },
  topHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingTop: 8,
    paddingBottom: 8,
  },
  menuIconButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Colors.paper,
    borderWidth: 1,
    borderColor: Colors.borderLight,
    alignItems: 'center',
    justifyContent: 'center',
    ...Shadows.subtle,
  },
  geminiTitleWrap: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    paddingHorizontal: 8,
  },
  geminiTitleText: {
    fontFamily: Fonts.displayBold,
    fontSize: 20,
    lineHeight: 26,
    letterSpacing: -0.2,
    color: Colors.ink900,
  },
  profileIconButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Colors.terracottaSoft,
    borderWidth: 2,
    borderColor: Colors.terracottaDark,
    alignItems: 'center',
    justifyContent: 'center',
    ...Shadows.subtle,
  },
  keyboardBody: {
    flex: 1,
  },
  sosSentBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    marginHorizontal: 14,
    marginTop: 10,
    backgroundColor: Colors.terracottaSoft,
    borderWidth: 1.5,
    borderColor: '#fed7aa',
    borderRadius: Radii.md,
    paddingHorizontal: 12,
    paddingVertical: 10,
    ...Shadows.subtle,
  },
  sosSentLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    flex: 1,
  },
  sosSentIconWrap: {
    width: 30,
    height: 30,
    borderRadius: 10,
    backgroundColor: Colors.terracotta,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sosSentTextWrap: {
    flex: 1,
  },
  sosSentTitle: {
    fontFamily: Fonts.sansBold,
    fontSize: 12.5,
    color: Colors.terracottaDark,
  },
  sosSentSub: {
    fontFamily: Fonts.sans,
    fontSize: 11,
    color: Colors.ink600,
  },
  sosSentActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  sosSentCallBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: Colors.terracotta,
    borderRadius: Radii.full,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  sosSentCallText: {
    fontFamily: Fonts.sansBold,
    fontSize: 11.5,
    color: '#ffffff',
  },
  sosSentDismissBtn: {
    backgroundColor: Colors.paper,
    borderWidth: 1,
    borderColor: Colors.borderSubtle,
    borderRadius: Radii.full,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  sosSentDismissText: {
    fontFamily: Fonts.sansSemiBold,
    fontSize: 11.5,
    color: Colors.ink600,
  },
  feedArea: {
    flex: 1,
    position: 'relative',
  },
  feedScrollView: {
    flex: 1,
  },
  feedScrollContent: {
    flexGrow: 1,
    paddingBottom: 74,
  },
  floatingSosWrap: {
    position: 'absolute',
    right: 16,
    bottom: 12,
    alignItems: 'flex-end',
  },
  messagesList: {
    paddingVertical: 10,
  },
  tourBannerCard: {
    marginHorizontal: 14,
    marginTop: 12,
    marginBottom: 4,
    backgroundColor: Colors.paper,
    borderWidth: 1.5,
    borderColor: '#fed7aa',
    borderRadius: Radii.xl,
    padding: 16,
    ...Shadows.card,
  },
  tourBannerTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  tourBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: Colors.terracottaSoft,
    borderWidth: 1,
    borderColor: '#fed7aa',
    borderRadius: Radii.full,
    paddingHorizontal: 10,
    paddingVertical: 3,
  },
  tourBadgeText: {
    fontFamily: Fonts.sansBold,
    fontSize: 11,
    color: Colors.terracotta,
  },
  tourSkipLink: {
    fontFamily: Fonts.sansSemiBold,
    fontSize: 12,
    color: Colors.ink500,
  },
  tourBannerTitle: {
    fontFamily: Fonts.serifBold,
    fontSize: 17.5,
    color: Colors.ink900,
    marginBottom: 4,
  },
  tourBannerSub: {
    fontFamily: Fonts.sans,
    fontSize: 12.5,
    color: Colors.ink600,
    lineHeight: 18,
    marginBottom: 14,
  },
  tourBannerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  watchTourButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    flex: 1,
    backgroundColor: Colors.terracotta,
    borderRadius: Radii.md,
    paddingVertical: 11,
    ...Shadows.subtle,
  },
  watchTourButtonText: {
    fontFamily: Fonts.sansBold,
    fontSize: 13.5,
    color: '#ffffff',
  },
  skipTourButton: {
    backgroundColor: Colors.sand50,
    borderWidth: 1,
    borderColor: Colors.borderSubtle,
    borderRadius: Radii.md,
    paddingHorizontal: 18,
    paddingVertical: 11,
  },
  skipTourButtonText: {
    fontFamily: Fonts.sansSemiBold,
    fontSize: 13,
    color: Colors.ink600,
  },
});
