import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Animated,
  KeyboardAvoidingView,
  Modal,
  PanResponder,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  TouchableWithoutFeedback,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  CloseIcon,
  HistoryIcon,
  SearchIcon,
} from '@/components/common/SvgIcons';
import { Colors, Fonts, Radii, Shadows } from '@/constants/theme';
import { useHealthChat } from '@/context/HealthChatContext';
import { ChatSession } from '@/types';

interface ChatSearchModalProps {
  visible: boolean;
  onClose: () => void;
  onSelectChat: (id: number) => void;
}

const DAY_MS = 864e5;

function formatChatDate(ts: number): string {
  const startOfToday = new Date().setHours(0, 0, 0, 0);
  if (ts >= startOfToday) {
    return new Date(ts).toLocaleTimeString([], {
      hour: 'numeric',
      minute: '2-digit',
    });
  }
  if (ts >= startOfToday - DAY_MS) {
    return 'Yesterday';
  }
  return new Date(ts).toLocaleDateString([], {
    month: 'short',
    day: 'numeric',
  });
}

function getSearchSnippet(chat: ChatSession, query: string): string {
  const q = query.trim().toLowerCase();
  if (!q) {
    const firstUserMsg = chat.msgs.find(m => m.r === 'me' && m.t)?.t;
    return firstUserMsg || `${chat.msgs.length} messages`;
  }
  const matchedMsg = chat.msgs.find(m => {
    const body = `${m.t || ''} ${m.h || ''} ${m.clinicalData?.lead || ''}`.toLowerCase();
    return body.includes(q);
  });
  if (matchedMsg) {
    return (
      matchedMsg.t ||
      matchedMsg.h ||
      matchedMsg.clinicalData?.lead ||
      chat.title
    );
  }
  return `${chat.who} · ${chat.msgs.length} messages`;
}

/**
 * Gemini-style modal bottom sheet for searching MediAI chat history.
 * Supports swiping down on the drag handle, header, or top of list to dismiss
 * back to the toggle sidebar.
 */
export function ChatSearchModal({
  visible,
  onClose,
  onSelectChat,
}: ChatSearchModalProps) {
  return (
    <Modal
      visible={visible}
      transparent
      animationType="none"
      statusBarTranslucent
      onRequestClose={onClose}>
      {visible ? (
        <SearchSheetContent
          key="chat_search_open"
          onClose={onClose}
          onSelectChat={onSelectChat}
        />
      ) : null}
    </Modal>
  );
}

function SearchSheetContent({
  onClose,
  onSelectChat,
}: {
  onClose: () => void;
  onSelectChat: (id: number) => void;
}) {
  const insets = useSafeAreaInsets();
  const { chats, currentChatId } = useHealthChat();

  const [query, setQuery] = useState('');
  const [isScrollAtTop, setIsScrollAtTop] = useState(true);

  const [translateY] = useState(() => new Animated.Value(480));
  const [scrimOpacity] = useState(() => new Animated.Value(0));

  useEffect(() => {
    Animated.parallel([
      Animated.timing(translateY, {
        toValue: 0,
        duration: 240,
        useNativeDriver: true,
      }),
      Animated.timing(scrimOpacity, {
        toValue: 1,
        duration: 220,
        useNativeDriver: true,
      }),
    ]).start();
  }, [scrimOpacity, translateY]);

  const animateDismiss = useCallback(() => {
    Animated.parallel([
      Animated.timing(translateY, {
        toValue: 640,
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
    });
  }, [onClose, scrimOpacity, translateY]);

  const [handlePanResponder, sheetPanResponder] = useMemo(() => {
    const handleRelease = (dy: number, vy: number) => {
      if (dy > 80 || vy > 0.55) {
        animateDismiss();
      } else {
        Animated.parallel([
          Animated.spring(translateY, {
            toValue: 0,
            useNativeDriver: true,
            bounciness: 4,
          }),
          Animated.timing(scrimOpacity, {
            toValue: 1,
            duration: 140,
            useNativeDriver: true,
          }),
        ]).start();
      }
    };

    const createSwipeResponder = (
      captureOnStart: boolean,
      thresholdDy: number,
      requireTopScroll = false
    ) =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => captureOnStart,
        onMoveShouldSetPanResponder: (_, gestureState) =>
          (!requireTopScroll || isScrollAtTop) &&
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
      createSwipeResponder(true, 3),
      createSwipeResponder(false, 10, true),
    ];
  }, [animateDismiss, isScrollAtTop, scrimOpacity, translateY]);

  const filteredChats = useMemo(() => {
    const q = query.trim().toLowerCase();
    const sorted = [...chats].sort((a, b) => b.ts - a.ts);
    if (!q) return sorted;
    return sorted.filter(c => {
      if (c.title.toLowerCase().includes(q)) return true;
      if (c.who.toLowerCase().includes(q)) return true;
      return c.msgs.some(m =>
        `${m.t || ''} ${m.h || ''} ${m.clinicalData?.lead || ''}`
          .toLowerCase()
          .includes(q)
      );
    });
  }, [chats, query]);

  return (
    <KeyboardAvoidingView
      style={styles.overlay}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <TouchableWithoutFeedback onPress={animateDismiss}>
        <Animated.View style={[styles.scrim, { opacity: scrimOpacity }]} />
      </TouchableWithoutFeedback>

      <Animated.View
        style={[
          styles.sheet,
          {
            paddingBottom: Math.max(insets.bottom, 16),
            transform: [{ translateY }],
          },
        ]}
        {...sheetPanResponder.panHandlers}>
        {/* Drag Handle */}
        <View style={styles.dragZone} {...handlePanResponder.panHandlers}>
          <View style={styles.grabHandle} />
        </View>

        {/* Gemini-Style Search Input Pill */}
        <View style={styles.searchHeader}>
          <View style={styles.searchPill}>
            <SearchIcon size={18} color={Colors.terracotta} />
            <TextInput
              style={styles.searchInput}
              placeholder="Search MediAI chats"
              placeholderTextColor={Colors.ink400}
              value={query}
              onChangeText={setQuery}
              autoFocus
              returnKeyType="search"
            />
            {query.length > 0 && (
              <TouchableOpacity
                style={styles.clearBtn}
                onPress={() => setQuery('')}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                accessibilityLabel="Clear search">
                <CloseIcon size={13} color={Colors.ink600} />
              </TouchableOpacity>
            )}
          </View>
        </View>

        {/* Section Label */}
        <View style={styles.resultsMetaRow}>
          <Text style={styles.resultsMetaText}>
            {query.trim()
              ? `${filteredChats.length} matching conversation${filteredChats.length === 1 ? '' : 's'}`
              : 'Recent Conversations'}
          </Text>
        </View>

        {/* Dynamic Filtered Results */}
        <ScrollView
          style={styles.resultsScroll}
          contentContainerStyle={styles.resultsContent}
          keyboardShouldPersistTaps="handled"
          onScroll={e => {
            const atTop = e.nativeEvent.contentOffset.y <= 2;
            setIsScrollAtTop(prev => (prev === atTop ? prev : atTop));
          }}
          scrollEventThrottle={16}
          showsVerticalScrollIndicator={false}>
          {filteredChats.length === 0 ? (
            <View style={styles.emptyWrap}>
              <View style={styles.emptyIcon}>
                <SearchIcon size={20} color={Colors.terracotta} />
              </View>
              <Text style={styles.emptyTitle}>
                {chats.length === 0
                  ? 'No conversations yet'
                  : 'No matching MediAI chats'}
              </Text>
              <Text style={styles.emptySub}>
                {chats.length === 0
                  ? 'Start asking health questions to build your searchable chat history.'
                  : `Nothing matched "${query.trim()}". Try another symptom or keyword.`}
              </Text>
            </View>
          ) : (
            filteredChats.map(chat => {
              const isActive = chat.id === currentChatId;
              return (
                <TouchableOpacity
                  key={chat.id}
                  style={[
                    styles.resultRow,
                    isActive && styles.resultRowActive,
                  ]}
                  onPress={() => onSelectChat(chat.id)}
                  activeOpacity={0.78}>
                  <View
                    style={[
                      styles.resultIcon,
                      isActive && styles.resultIconActive,
                    ]}>
                    <HistoryIcon
                      size={15}
                      color={isActive ? Colors.terracotta : Colors.ink500}
                    />
                  </View>

                  <View style={styles.resultTextWrap}>
                    <Text
                      style={[
                        styles.resultTitle,
                        isActive && styles.resultTitleActive,
                      ]}
                      numberOfLines={1}>
                      {chat.title}
                    </Text>
                    <Text style={styles.resultSnippet} numberOfLines={1}>
                      {getSearchSnippet(chat, query)}
                    </Text>
                  </View>

                  <Text style={styles.resultDate}>
                    {formatChatDate(chat.ts)}
                  </Text>
                </TouchableOpacity>
              );
            })
          )}
        </ScrollView>
      </Animated.View>
    </KeyboardAvoidingView>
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
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(28, 25, 23, 0.45)',
  },
  sheet: {
    height: '82%',
    backgroundColor: '#f7f3ed',
    borderTopLeftRadius: Radii.xl,
    borderTopRightRadius: Radii.xl,
    overflow: 'hidden',
    ...Shadows.modal,
  },
  dragZone: {
    width: '100%',
    alignItems: 'center',
    paddingTop: 12,
    paddingBottom: 10,
    backgroundColor: Colors.paper,
  },
  grabHandle: {
    width: 44,
    height: 5,
    borderRadius: 2.5,
    backgroundColor: Colors.sand300,
  },
  searchHeader: {
    backgroundColor: Colors.paper,
    paddingHorizontal: 16,
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderLight,
  },
  searchPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: Colors.sand50,
    borderWidth: 1.5,
    borderColor: '#fed7aa',
    borderRadius: Radii.full,
    paddingHorizontal: 14,
    height: 46,
  },
  searchInput: {
    flex: 1,
    fontFamily: Fonts.sansMedium,
    fontSize: 15,
    color: Colors.ink900,
    paddingVertical: 0,
  },
  clearBtn: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: Colors.sand200,
    alignItems: 'center',
    justifyContent: 'center',
  },
  resultsMetaRow: {
    paddingHorizontal: 18,
    paddingTop: 12,
    paddingBottom: 6,
  },
  resultsMetaText: {
    fontFamily: Fonts.sansBold,
    fontSize: 11.5,
    color: Colors.ink500,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  resultsScroll: {
    flex: 1,
  },
  resultsContent: {
    paddingHorizontal: 14,
    paddingBottom: 18,
  },
  emptyWrap: {
    backgroundColor: Colors.paper,
    borderWidth: 1,
    borderColor: Colors.borderLight,
    borderRadius: Radii.lg,
    padding: 24,
    marginTop: 8,
    alignItems: 'center',
  },
  emptyIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: Colors.terracottaSoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  emptyTitle: {
    fontFamily: Fonts.sansBold,
    fontSize: 15,
    color: Colors.ink900,
    marginBottom: 4,
  },
  emptySub: {
    fontFamily: Fonts.sans,
    fontSize: 12.5,
    color: Colors.ink500,
    textAlign: 'center',
    lineHeight: 18,
  },
  resultRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    backgroundColor: Colors.paper,
    borderWidth: 1,
    borderColor: Colors.borderLight,
    borderRadius: Radii.md,
    paddingHorizontal: 12,
    paddingVertical: 11,
    marginBottom: 8,
  },
  resultRowActive: {
    backgroundColor: Colors.terracottaSoft,
    borderColor: '#fed7aa',
  },
  resultIcon: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: Colors.sand100,
    alignItems: 'center',
    justifyContent: 'center',
  },
  resultIconActive: {
    backgroundColor: Colors.paper,
  },
  resultTextWrap: {
    flex: 1,
    minWidth: 0,
  },
  resultTitle: {
    fontFamily: Fonts.sansBold,
    fontSize: 14,
    color: Colors.ink900,
  },
  resultTitleActive: {
    color: Colors.terracottaDark,
  },
  resultSnippet: {
    fontFamily: Fonts.sans,
    fontSize: 12,
    color: Colors.ink500,
    marginTop: 2,
  },
  resultDate: {
    fontFamily: Fonts.sansMedium,
    fontSize: 11,
    color: Colors.ink400,
  },
});
