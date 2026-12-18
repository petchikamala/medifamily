import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Animated,
  Modal,
  PanResponder,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  TouchableWithoutFeedback,
  useWindowDimensions,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Avatar } from '@/components/common/Avatar';
import {
  CheckIcon,
  CloseIcon,
  EditIcon,
  HistoryIcon,
  MedicalLogo,
  MoreHorizontalIcon,
  PlusIcon,
  SearchIcon,
  TrashIcon,
} from '@/components/common/SvgIcons';
import { ChatSearchModal } from '@/components/modals/ChatSearchModal';
import { ModalToastHost, useToast } from '@/components/common/Toast';
import { Colors, Fonts, Radii, Shadows } from '@/constants/theme';
import { useAuth } from '@/context/AuthContext';
import { useHealthChat } from '@/context/HealthChatContext';
import { ChatSession } from '@/types';

interface ChatSidebarDrawerProps {
  visible: boolean;
  onClose: () => void;
  onNewChat: () => void;
  onOpenProfile: () => void;
}

const DAY_MS = 864e5;

function getHistoryGroup(ts: number): string {
  const startOfToday = new Date().setHours(0, 0, 0, 0);
  if (ts >= startOfToday) return 'Today';
  if (ts >= startOfToday - DAY_MS) return 'Yesterday';
  if (ts >= startOfToday - 7 * DAY_MS) return 'Previous 7 days';
  return 'Older';
}

/**
 * ChatGPT / Gemini-style left slide-out sidebar drawer with New Chat and
 * inline scrollable recent chat history. Supports swipe-left to dismiss.
 */
export function ChatSidebarDrawer({
  visible,
  onClose,
  onNewChat,
  onOpenProfile,
}: ChatSidebarDrawerProps) {
  const { width: windowWidth } = useWindowDimensions();
  const drawerWidth = Math.min(312, Math.round(windowWidth * 0.82));

  return (
    <Modal
      visible={visible}
      transparent
      animationType="none"
      statusBarTranslucent
      onRequestClose={onClose}>
      {visible ? (
        <SidebarContent
          key="sidebar_open"
          drawerWidth={drawerWidth}
          onClose={onClose}
          onNewChat={onNewChat}
          onOpenProfile={onOpenProfile}
        />
      ) : null}
    </Modal>
  );
}

function SidebarContent({
  drawerWidth,
  onClose,
  onNewChat,
  onOpenProfile,
}: {
  drawerWidth: number;
  onClose: () => void;
  onNewChat: () => void;
  onOpenProfile: () => void;
}) {
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const { chats, currentChatId, openChat, renameChat, deleteChat } =
    useHealthChat();
  const { showToast } = useToast();

  const [searchModalVisible, setSearchModalVisible] = useState(false);
  const [activeMenuId, setActiveMenuId] = useState<number | null>(null);
  const [renamingId, setRenamingId] = useState<number | null>(null);
  const [renameText, setRenameText] = useState('');

  const [slideX] = useState(() => new Animated.Value(-drawerWidth));
  const [scrimOpacity] = useState(() => new Animated.Value(0));

  useEffect(() => {
    Animated.parallel([
      Animated.timing(slideX, {
        toValue: 0,
        duration: 220,
        useNativeDriver: true,
      }),
      Animated.timing(scrimOpacity, {
        toValue: 1,
        duration: 220,
        useNativeDriver: true,
      }),
    ]).start();
  }, [scrimOpacity, slideX]);

  const animateClose = useCallback(
    (afterClose?: () => void) => {
      Animated.parallel([
        Animated.timing(slideX, {
          toValue: -drawerWidth,
          duration: 180,
          useNativeDriver: true,
        }),
        Animated.timing(scrimOpacity, {
          toValue: 0,
          duration: 180,
          useNativeDriver: true,
        }),
      ]).start(() => {
        onClose();
        afterClose?.();
      });
    },
    [drawerWidth, onClose, scrimOpacity, slideX]
  );

  const swipePanResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => false,
        onMoveShouldSetPanResponderCapture: (_, gestureState) =>
          gestureState.dx < -10 &&
          Math.abs(gestureState.dx) > Math.abs(gestureState.dy) * 1.25,
        onMoveShouldSetPanResponder: (_, gestureState) =>
          gestureState.dx < -10 &&
          Math.abs(gestureState.dx) > Math.abs(gestureState.dy) * 1.25,
        onPanResponderGrant: () => {
          slideX.stopAnimation();
          scrimOpacity.stopAnimation();
        },
        onPanResponderMove: (_, gestureState) => {
          const clampedX = Math.max(-drawerWidth, Math.min(0, gestureState.dx));
          slideX.setValue(clampedX);
          scrimOpacity.setValue(Math.max(0, 1 + clampedX / drawerWidth));
        },
        onPanResponderRelease: (_, gestureState) => {
          if (gestureState.dx < -drawerWidth * 0.18 || gestureState.vx < -0.25) {
            animateClose();
          } else {
            Animated.parallel([
              Animated.spring(slideX, {
                toValue: 0,
                useNativeDriver: true,
                bounciness: 4,
              }),
              Animated.timing(scrimOpacity, {
                toValue: 1,
                duration: 150,
                useNativeDriver: true,
              }),
            ]).start();
          }
        },
        onPanResponderTerminate: (_, gestureState) => {
          if (gestureState.dx < -drawerWidth * 0.18 || gestureState.vx < -0.25) {
            animateClose();
          } else {
            Animated.parallel([
              Animated.spring(slideX, {
                toValue: 0,
                useNativeDriver: true,
                bounciness: 4,
              }),
              Animated.timing(scrimOpacity, {
                toValue: 1,
                duration: 150,
                useNativeDriver: true,
              }),
            ]).start();
          }
        },
      }),
    [animateClose, drawerWidth, scrimOpacity, slideX]
  );

  const groupedChats = useMemo(() => {
    const sorted = [...chats].sort((a, b) => b.ts - a.ts);
    const groups: Record<string, ChatSession[]> = {};
    sorted.forEach(chat => {
      const group = getHistoryGroup(chat.ts);
      if (!groups[group]) groups[group] = [];
      groups[group].push(chat);
    });
    return groups;
  }, [chats]);

  const handleOpenChatItem = (id: number) => {
    animateClose(() => {
      openChat(id);
    });
  };

  const handleStartRename = (id: number, currentTitle: string) => {
    setRenamingId(id);
    setRenameText(currentTitle);
    setActiveMenuId(null);
  };

  const handleSaveRename = async (id: number) => {
    if (renameText.trim()) {
      await renameChat(id, renameText.trim());
      showToast('Chat renamed');
    }
    setRenamingId(null);
  };

  const handleDeleteChat = async (id: number) => {
    await deleteChat(id);
    setActiveMenuId(null);
    showToast('Chat deleted');
  };

  const displayName = user.name?.trim() || 'Medi Family';
  const displayEmail = user.email?.trim() || '';

  return (
    <View style={styles.overlay} {...swipePanResponder.panHandlers}>
      <TouchableWithoutFeedback onPress={() => animateClose()}>
        <Animated.View
          style={[styles.scrim, { opacity: scrimOpacity }]}
        />
      </TouchableWithoutFeedback>

      <Animated.View
        style={[
          styles.drawer,
          {
            width: drawerWidth,
            paddingTop: insets.top + 14,
            paddingBottom: Math.max(insets.bottom, 18),
            transform: [{ translateX: slideX }],
          },
        ]}>
        {/* Clean Top Brand Row (no "active ..." subtitle) */}
        <View style={styles.brandRow}>
          <View style={styles.brandLeft}>
            <View style={styles.brandLogoTile}>
              <MedicalLogo size={22} color={Colors.terracotta} />
            </View>
            <Text style={styles.brandTitle}>Medi Family</Text>
          </View>

          <TouchableOpacity
            style={styles.closeBtn}
            onPress={() => animateClose()}
            accessibilityRole="button"
            accessibilityLabel="Close menu">
            <CloseIcon size={17} color={Colors.ink800} />
          </TouchableOpacity>
        </View>

        {/* Single-Line New Chat Button */}
        <TouchableOpacity
          style={styles.newChatButton}
          onPress={() => animateClose(onNewChat)}
          activeOpacity={0.85}>
          <View style={styles.newChatIcon}>
            <PlusIcon size={16} color="#ffffff" />
          </View>
          <Text style={styles.newChatLabel} numberOfLines={1}>
            New Chat
          </Text>
        </TouchableOpacity>

        {/* Chat History Header + Gemini-Style Search Button */}
        <View style={styles.historySectionHeader}>
          <View style={styles.historySectionLeft}>
            <HistoryIcon size={14} color={Colors.ink500} />
            <Text style={styles.historySectionTitle}>Chat History</Text>
          </View>

          <TouchableOpacity
            style={styles.historySearchBtn}
            onPress={() => setSearchModalVisible(true)}
            activeOpacity={0.75}
            accessibilityRole="button"
            accessibilityLabel="Search MediAI chats">
            <SearchIcon size={16} color={Colors.ink800} />
          </TouchableOpacity>
        </View>

        <ScrollView
          style={styles.historyScroll}
          contentContainerStyle={styles.historyScrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled">
          {Object.keys(groupedChats).length === 0 ? (
            <View style={styles.emptyHistoryBox}>
              <Text style={styles.emptyHistoryTitle}>No recent chats yet</Text>
              <Text style={styles.emptyHistorySub}>
                Your saved conversations will appear here.
              </Text>
            </View>
          ) : (
            Object.entries(groupedChats).map(([groupTitle, groupItems]) => (
              <View key={groupTitle} style={styles.groupBlock}>
                <Text style={styles.groupHeader}>{groupTitle}</Text>

                {groupItems.map(c => {
                  const isSelected = c.id === currentChatId;
                  const isMenuOpen = activeMenuId === c.id;
                  const isEditing = renamingId === c.id;

                  return (
                    <View
                      key={c.id}
                      style={[
                        styles.chatItemWrap,
                        isSelected && styles.chatItemWrapActive,
                      ]}>
                      <View style={styles.chatItemRow}>
                        {isEditing ? (
                          <View style={styles.renameInputWrap}>
                            <TextInput
                              style={styles.renameInput}
                              value={renameText}
                              onChangeText={setRenameText}
                              autoFocus
                              onSubmitEditing={() => handleSaveRename(c.id)}
                            />
                            <TouchableOpacity
                              style={styles.renameSaveBtn}
                              onPress={() => handleSaveRename(c.id)}>
                              <CheckIcon size={14} color={Colors.emerald} />
                            </TouchableOpacity>
                          </View>
                        ) : (
                          <TouchableOpacity
                            style={styles.chatItemTouchable}
                            onPress={() => handleOpenChatItem(c.id)}
                            activeOpacity={0.75}>
                            <Text
                              style={[
                                styles.chatItemTitle,
                                isSelected && styles.chatItemTitleActive,
                              ]}
                              numberOfLines={1}>
                              {c.title}
                            </Text>
                          </TouchableOpacity>
                        )}

                        <TouchableOpacity
                          style={styles.moreButton}
                          onPress={() =>
                            setActiveMenuId(isMenuOpen ? null : c.id)
                          }
                          hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}>
                          <MoreHorizontalIcon size={15} color={Colors.ink500} />
                        </TouchableOpacity>
                      </View>

                      {isMenuOpen && (
                        <View style={styles.menuActionsRow}>
                          <TouchableOpacity
                            style={styles.menuActionBtn}
                            onPress={() => handleStartRename(c.id, c.title)}>
                            <EditIcon size={12} color={Colors.ink600} />
                            <Text style={styles.menuActionText}>Rename</Text>
                          </TouchableOpacity>

                          <TouchableOpacity
                            style={[
                              styles.menuActionBtn,
                              styles.menuActionDelete,
                            ]}
                            onPress={() => handleDeleteChat(c.id)}>
                            <TrashIcon size={12} color={Colors.alert} />
                            <Text
                              style={[
                                styles.menuActionText,
                                { color: Colors.alert },
                              ]}>
                              Delete
                            </Text>
                          </TouchableOpacity>
                        </View>
                      )}
                    </View>
                  );
                })}
              </View>
            ))
          )}
        </ScrollView>

        {/* Bottom User Profile Section (Tappable to Open My Profile) */}
        <View style={styles.footer}>
          <TouchableOpacity
            style={styles.userCard}
            onPress={() => animateClose(onOpenProfile)}
            activeOpacity={0.8}
            accessibilityRole="button"
            accessibilityLabel="Open My Profile">
            <Avatar
              relation="You"
              name={displayName}
              photoUrl={user.photo}
              size={38}
              radius={19}
            />
            <View style={styles.userMeta}>
              <Text style={styles.userName} numberOfLines={1}>
                {displayName}
              </Text>
              {Boolean(displayEmail) && (
                <Text style={styles.userEmail} numberOfLines={1}>
                  {displayEmail}
                </Text>
              )}
            </View>
          </TouchableOpacity>
        </View>
      </Animated.View>

      {/* Gemini-Style Bottom-Sheet Chat Search Popup */}
      <ChatSearchModal
        visible={searchModalVisible}
        onClose={() => setSearchModalVisible(false)}
        onSelectChat={id => {
          setSearchModalVisible(false);
          animateClose(() => openChat(id));
        }}
      />

      <ModalToastHost translucentStatusBar />
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    flexDirection: 'row',
  },
  scrim: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(28, 25, 23, 0.48)',
  },
  drawer: {
    height: '100%',
    backgroundColor: Colors.paper,
    borderTopRightRadius: Radii.xl,
    borderBottomRightRadius: Radii.xl,
    paddingHorizontal: 20,
    ...Shadows.modal,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderLight,
    marginBottom: 18,
  },
  brandLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
  },
  brandLogoTile: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: Colors.terracottaSoft,
    borderWidth: 1,
    borderColor: '#fed7aa',
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandTitle: {
    fontFamily: Fonts.serifBold,
    fontSize: 18.5,
    color: Colors.ink900,
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: Colors.sand100,
    alignItems: 'center',
    justifyContent: 'center',
  },
  newChatButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: Colors.terracottaSoft,
    borderWidth: 1.5,
    borderColor: '#fed7aa',
    borderRadius: Radii.lg,
    paddingHorizontal: 14,
    paddingVertical: 12,
    marginBottom: 22,
  },
  newChatIcon: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: Colors.terracotta,
    alignItems: 'center',
    justifyContent: 'center',
  },
  newChatLabel: {
    fontFamily: Fonts.sansBold,
    fontSize: 15,
    color: Colors.terracottaDark,
  },
  historySectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: 10,
    marginBottom: 10,
    paddingHorizontal: 2,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderLight,
  },
  historySectionLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  historySectionTitle: {
    fontFamily: Fonts.sansBold,
    fontSize: 11.5,
    color: Colors.ink500,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },
  historySearchBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: Colors.sand100,
    borderWidth: 1,
    borderColor: Colors.borderSubtle,
    alignItems: 'center',
    justifyContent: 'center',
  },
  historyScroll: {
    flex: 1,
  },
  historyScrollContent: {
    paddingTop: 2,
    paddingBottom: 16,
  },
  emptyHistoryBox: {
    backgroundColor: Colors.sand50,
    borderWidth: 1,
    borderColor: Colors.borderLight,
    borderRadius: Radii.lg,
    padding: 18,
    marginTop: 6,
  },
  emptyHistoryTitle: {
    fontFamily: Fonts.sansBold,
    fontSize: 14,
    color: Colors.ink800,
    marginBottom: 4,
  },
  emptyHistorySub: {
    fontFamily: Fonts.sans,
    fontSize: 12.5,
    color: Colors.ink500,
    lineHeight: 18,
  },
  groupBlock: {
    marginBottom: 18,
  },
  groupHeader: {
    fontFamily: Fonts.sansBold,
    fontSize: 11,
    letterSpacing: 0.5,
    color: Colors.ink400,
    paddingHorizontal: 6,
    marginBottom: 8,
  },
  chatItemWrap: {
    borderRadius: Radii.md,
    paddingHorizontal: 10,
    paddingVertical: 9,
    marginBottom: 4,
  },
  chatItemWrapActive: {
    backgroundColor: Colors.terracottaSoft,
    borderWidth: 1,
    borderColor: '#fed7aa',
  },
  chatItemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  chatItemTouchable: {
    flex: 1,
    paddingVertical: 2,
  },
  chatItemTitle: {
    fontFamily: Fonts.sansMedium,
    fontSize: 14,
    color: Colors.ink800,
  },
  chatItemTitleActive: {
    fontFamily: Fonts.sansBold,
    color: Colors.terracottaDark,
  },
  moreButton: {
    padding: 4,
  },
  renameInputWrap: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  renameInput: {
    flex: 1,
    fontFamily: Fonts.sansMedium,
    fontSize: 13.5,
    color: Colors.ink900,
    backgroundColor: Colors.paper,
    borderWidth: 1,
    borderColor: Colors.terracotta,
    borderRadius: Radii.sm,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  renameSaveBtn: {
    padding: 4,
  },
  menuActionsRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 6,
    paddingTop: 6,
    borderTopWidth: 1,
    borderTopColor: Colors.borderLight,
  },
  menuActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingVertical: 4,
    paddingHorizontal: 8,
    borderRadius: Radii.sm,
    backgroundColor: Colors.sand100,
  },
  menuActionDelete: {
    backgroundColor: Colors.alertSoft,
  },
  menuActionText: {
    fontFamily: Fonts.sansSemiBold,
    fontSize: 11.5,
    color: Colors.ink600,
  },
  footer: {
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: Colors.borderLight,
  },
  userCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: Colors.sand50,
    borderWidth: 1,
    borderColor: Colors.borderLight,
    borderRadius: Radii.md,
    padding: 10,
  },
  userMeta: {
    flex: 1,
  },
  userName: {
    fontFamily: Fonts.sansBold,
    fontSize: 13.5,
    color: Colors.ink900,
  },
  userEmail: {
    fontFamily: Fonts.sans,
    fontSize: 11.5,
    color: Colors.ink500,
  },
});
