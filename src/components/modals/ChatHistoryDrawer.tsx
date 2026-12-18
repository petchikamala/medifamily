import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  TextInput,
  ScrollView,
  TouchableWithoutFeedback,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useHealthChat } from '@/context/HealthChatContext';
import { useAuth } from '@/context/AuthContext';
import { Avatar } from '@/components/common/Avatar';
import {
  CloseIcon,
  SearchIcon,
  PlusIcon,
  MoreHorizontalIcon,
  TrashIcon,
  EditIcon,
  CheckIcon,
} from '@/components/common/SvgIcons';
import { Colors, Fonts, Radii, Shadows } from '@/constants/theme';
import { useToast } from '@/components/common/Toast';
import { MemberRelation } from '@/types';

interface ChatHistoryDrawerProps {
  visible: boolean;
  onClose: () => void;
  onNavigateToProfile: () => void;
}

const t0 = new Date().setHours(0, 0, 0, 0);
const D = 864e5;

function getGroup(ts: number): string {
  if (ts >= t0) return 'Today';
  if (ts >= t0 - D) return 'Yesterday';
  if (ts >= t0 - 7 * D) return 'Previous 7 days';
  return 'Older';
}

export function ChatHistoryDrawer({
  visible,
  onClose,
  onNavigateToProfile,
}: ChatHistoryDrawerProps) {
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const { chats, currentChatId, openChat, startNewChat, renameChat, deleteChat, members } =
    useHealthChat();
  const { showToast } = useToast();

  const [searchQuery, setSearchQuery] = useState('');
  const [activeMenuId, setActiveMenuId] = useState<number | null>(null);
  const [renamingId, setRenamingId] = useState<number | null>(null);
  const [renameText, setRenameText] = useState('');

  const getRelationOf = (who: string): MemberRelation => {
    const found = members.find(m => m.n === who);
    return found ? found.r : 'Other';
  };

  const getPhotoOf = (who: string): string | undefined => {
    const found = members.find(m => m.n === who);
    return found?.photo;
  };

  const formatWhen = (ts: number): string => {
    const grp = getGroup(ts);
    if (grp === 'Today' || grp === 'Yesterday') {
      return new Date(ts).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
    }
    return new Date(ts).toLocaleDateString([], { day: 'numeric', month: 'short' });
  };

  const filteredChats = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const sorted = [...chats].sort((a, b) => b.ts - a.ts);
    if (!q) return sorted;
    return sorted.filter(
      c =>
        c.title.toLowerCase().includes(q) ||
        c.who.toLowerCase().includes(q) ||
        c.msgs.some(m => (m.t || '').toLowerCase().includes(q))
    );
  }, [chats, searchQuery]);

  const groupedChats = useMemo(() => {
    const groups: { [key: string]: typeof filteredChats } = {};
    filteredChats.forEach(c => {
      const g = getGroup(c.ts);
      if (!groups[g]) groups[g] = [];
      groups[g].push(c);
    });
    return groups;
  }, [filteredChats]);

  const handleStartNewChat = () => {
    startNewChat();
    onClose();
    showToast('Started new chat');
  };

  const handleOpenChat = (id: number) => {
    openChat(id);
    onClose();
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

  const handleDelete = async (id: number) => {
    await deleteChat(id);
    setActiveMenuId(null);
    showToast('Chat deleted');
  };

  return (
    <Modal
      visible={visible}
      animationType="fade"
      transparent
      onRequestClose={onClose}>
      <View style={styles.overlay}>
        <TouchableWithoutFeedback onPress={onClose}>
          <View style={styles.scrim} />
        </TouchableWithoutFeedback>

        <View style={[styles.drawer, { paddingTop: insets.top + 10, paddingBottom: Math.max(insets.bottom, 12) }]}>
          {/* Drawer Header */}
          <View style={styles.drawerHeader}>
            <Text style={styles.drawerTitle}>Chat History</Text>
            <TouchableOpacity
              style={styles.closeButton}
              onPress={onClose}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
              <CloseIcon size={16} color={Colors.ink800} />
            </TouchableOpacity>
          </View>

          {/* Search Bar */}
          <View style={styles.searchBar}>
            <SearchIcon size={16} color={Colors.ink400} />
            <TextInput
              style={styles.searchInput}
              placeholder="Search chats..."
              placeholderTextColor={Colors.ink400}
              value={searchQuery}
              onChangeText={setSearchQuery}
              clearButtonMode="while-editing"
            />
          </View>

          {/* New Chat Button */}
          <TouchableOpacity
            style={styles.newChatButton}
            onPress={handleStartNewChat}
            activeOpacity={0.8}>
            <PlusIcon size={16} color="#ffffff" />
            <Text style={styles.newChatButtonText}>Start New Chat</Text>
          </TouchableOpacity>

          {/* Chat List */}
          <ScrollView style={styles.listScrollView} contentContainerStyle={styles.listScrollContent}>
            {Object.keys(groupedChats).length === 0 ? (
              <View style={styles.emptyWrap}>
                <Text style={styles.emptyText}>
                  {searchQuery ? 'No past chats match your search.' : 'No chats logged yet. Ask your first family health question!'}
                </Text>
              </View>
            ) : (
              Object.entries(groupedChats).map(([groupTitle, groupItems]) => (
                <View key={groupTitle} style={styles.groupContainer}>
                  <Text style={styles.groupHeader}>{groupTitle}</Text>

                  {groupItems.map(c => {
                    const isSelected = c.id === currentChatId;
                    const isMenuOpen = activeMenuId === c.id;
                    const isEditing = renamingId === c.id;

                    return (
                      <View
                        key={c.id}
                        style={[styles.chatRow, isSelected && styles.chatRowSelected]}>
                        <View style={styles.chatRowMain}>
                          <Avatar
                            relation={getRelationOf(c.who)}
                            name={c.who}
                            photoUrl={getPhotoOf(c.who)}
                            size={32}
                            radius={12}
                          />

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
                              style={styles.chatInfoButton}
                              onPress={() => handleOpenChat(c.id)}
                              activeOpacity={0.7}>
                              <Text style={styles.chatTitle} numberOfLines={1}>
                                {c.title}
                              </Text>
                              <Text style={styles.chatMeta}>
                                {c.who} · {formatWhen(c.ts)}
                              </Text>
                            </TouchableOpacity>
                          )}

                          <TouchableOpacity
                            style={styles.moreButton}
                            onPress={() =>
                              setActiveMenuId(isMenuOpen ? null : c.id)
                            }>
                            <MoreHorizontalIcon size={16} color={Colors.ink500} />
                          </TouchableOpacity>
                        </View>

                        {/* Dropdown Options */}
                        {isMenuOpen && (
                          <View style={styles.menuActionsRow}>
                            <TouchableOpacity
                              style={styles.menuActionBtn}
                              onPress={() => handleStartRename(c.id, c.title)}>
                              <EditIcon size={13} color={Colors.ink800} />
                              <Text style={styles.menuActionText}>Rename</Text>
                            </TouchableOpacity>

                            <TouchableOpacity
                              style={[styles.menuActionBtn, styles.menuActionDelete]}
                              onPress={() => handleDelete(c.id)}>
                              <TrashIcon size={13} color={Colors.alert} />
                              <Text style={[styles.menuActionText, { color: Colors.alert }]}>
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

          {/* User Profile Footer */}
          <TouchableOpacity
            style={styles.profileFooter}
            onPress={() => {
              onClose();
              onNavigateToProfile();
            }}
            activeOpacity={0.8}>
            <Avatar
              relation="You"
              name={user.name}
              photoUrl={user.photo}
              size={36}
              radius={14}
            />
            <View style={styles.profileInfo}>
              <Text style={styles.profileName} numberOfLines={1}>
                {user.name}
              </Text>
              <Text style={styles.profileSub}>Manage family members & vitals ›</Text>
            </View>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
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
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: 'rgba(28, 25, 23, 0.45)',
  },
  drawer: {
    width: '85%',
    maxWidth: 360,
    backgroundColor: Colors.paper,
    height: '100%',
    ...Shadows.modal,
  },
  drawerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingBottom: 10,
  },
  drawerTitle: {
    fontFamily: Fonts.serifBold,
    fontSize: 19,
    color: Colors.ink900,
  },
  closeButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: Colors.sand50,
    alignItems: 'center',
    justifyContent: 'center',
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginHorizontal: 16,
    marginBottom: 10,
    backgroundColor: Colors.sand50,
    borderWidth: 1,
    borderColor: Colors.borderSubtle,
    borderRadius: Radii.md,
    paddingHorizontal: 12,
    height: 40,
  },
  searchInput: {
    flex: 1,
    fontFamily: Fonts.sansMedium,
    fontSize: 13.5,
    color: Colors.ink900,
    paddingVertical: 0,
  },
  newChatButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginHorizontal: 16,
    marginBottom: 12,
    backgroundColor: Colors.terracotta,
    borderRadius: Radii.md,
    paddingVertical: 11,
    ...Shadows.subtle,
  },
  newChatButtonText: {
    fontFamily: Fonts.sansBold,
    fontSize: 13.5,
    color: '#ffffff',
  },
  listScrollView: {
    flex: 1,
  },
  listScrollContent: {
    paddingHorizontal: 12,
    paddingBottom: 20,
  },
  emptyWrap: {
    padding: 24,
    alignItems: 'center',
  },
  emptyText: {
    fontFamily: Fonts.sans,
    fontSize: 13,
    color: Colors.ink500,
    textAlign: 'center',
    lineHeight: 18,
  },
  groupContainer: {
    marginBottom: 12,
  },
  groupHeader: {
    fontFamily: Fonts.sansBold,
    fontSize: 11,
    color: Colors.ink500,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
    paddingHorizontal: 8,
    paddingVertical: 6,
  },
  chatRow: {
    borderRadius: Radii.md,
    marginBottom: 4,
    padding: 6,
  },
  chatRowSelected: {
    backgroundColor: Colors.terracottaSoft,
  },
  chatRowMain: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  chatInfoButton: {
    flex: 1,
  },
  chatTitle: {
    fontFamily: Fonts.sansSemiBold,
    fontSize: 13.5,
    color: Colors.ink900,
  },
  chatMeta: {
    fontFamily: Fonts.sans,
    fontSize: 11.5,
    color: Colors.ink500,
    marginTop: 2,
  },
  moreButton: {
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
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
    fontSize: 13,
    borderWidth: 1.5,
    borderColor: Colors.terracotta,
    borderRadius: Radii.sm,
    paddingHorizontal: 8,
    paddingVertical: 4,
    backgroundColor: '#ffffff',
    color: Colors.ink900,
  },
  renameSaveBtn: {
    width: 28,
    height: 28,
    borderRadius: 6,
    backgroundColor: Colors.emeraldSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  menuActionsRow: {
    flexDirection: 'row',
    gap: 8,
    paddingTop: 8,
    marginTop: 6,
    borderTopWidth: 1,
    borderTopColor: Colors.borderLight,
    paddingHorizontal: 4,
  },
  menuActionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: Colors.sand50,
    borderWidth: 1,
    borderColor: Colors.borderSubtle,
    borderRadius: Radii.sm,
    paddingVertical: 6,
  },
  menuActionDelete: {
    borderColor: Colors.alertBorder,
    backgroundColor: Colors.alertSoft,
  },
  menuActionText: {
    fontFamily: Fonts.sansSemiBold,
    fontSize: 12,
    color: Colors.ink800,
  },
  profileFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: Colors.borderLight,
    backgroundColor: Colors.sand25,
  },
  profileInfo: {
    flex: 1,
  },
  profileName: {
    fontFamily: Fonts.sansBold,
    fontSize: 14,
    color: Colors.ink900,
  },
  profileSub: {
    fontFamily: Fonts.sans,
    fontSize: 11.5,
    color: Colors.terracotta,
    marginTop: 1,
  },
});
