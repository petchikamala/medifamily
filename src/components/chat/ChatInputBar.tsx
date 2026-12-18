import {
  CloseIcon,
  DocumentIcon,
  PlusIcon,
  SendIcon,
} from '@/components/common/SvgIcons';
import { Colors, Fonts, Radii, Shadows } from '@/constants/theme';
import { useHealthChat } from '@/context/HealthChatContext';
import { Attachment } from '@/types';
import { Image } from 'expo-image';
import React, { useEffect, useState } from 'react';
import {
  Keyboard,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

interface ChatInputBarProps {
  onOpenAttachmentSheet: () => void;
  pendingAttachment: Attachment | null;
  onClearAttachment: () => void;
  onInputHeightChange?: () => void;
  inputRowRef?: React.RefObject<React.ElementRef<typeof View> | null>;
  attachmentRef?: React.RefObject<React.ElementRef<typeof View> | null>;
}

/**
 * Clean ChatGPT-style single-line capsule input bar styled with Medi Family's
 * warm paper & terracotta theme, expanding smoothly for multi-line messages.
 */
export function ChatInputBar({
  onOpenAttachmentSheet,
  pendingAttachment,
  onClearAttachment,
  onInputHeightChange,
  inputRowRef,
  attachmentRef,
}: ChatInputBarProps) {
  const insets = useSafeAreaInsets();
  const { sendMessage, isAiTyping } = useHealthChat();
  const [inputText, setInputText] = useState('');
  const [isFocused, setIsFocused] = useState(false);
  const [isKeyboardVisible, setIsKeyboardVisible] = useState(false);

  useEffect(() => {
    const showSub = Keyboard.addListener(
      Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow',
      () => setIsKeyboardVisible(true)
    );
    const hideSub = Keyboard.addListener(
      Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide',
      () => setIsKeyboardVisible(false)
    );
    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, []);

  const canSend =
    (Boolean(inputText.trim()) || Boolean(pendingAttachment)) && !isAiTyping;

  const handleSend = () => {
    if (!canSend) return;
    sendMessage(inputText.trim(), pendingAttachment);
    setInputText('');
    onClearAttachment();
  };

  const formatFileSize = (bytes: number) => {
    if (bytes > 1048576) {
      return (bytes / 1048576).toFixed(1) + ' MB';
    }
    return Math.max(1, Math.round(bytes / 1024)) + ' KB';
  };

  const bottomPadding = isKeyboardVisible
    ? Platform.OS === 'android'
      ? 14
      : 10
    : Math.max(insets.bottom + 10, Platform.OS === 'android' ? 32 : 24);

  return (
    <View style={[styles.container, { paddingBottom: bottomPadding }]}>
      {/* Attachment Preview Chip Above the Single-Line Input Pill */}
      {pendingAttachment && (
        <View style={styles.previewContainer}>
          {pendingAttachment.uri &&
          pendingAttachment.kind !== 'Lab Document' ? (
            <Image
              source={{ uri: pendingAttachment.uri }}
              style={styles.previewThumb}
              contentFit="cover"
            />
          ) : (
            <View style={styles.previewDocIcon}>
              <DocumentIcon size={18} color={Colors.terracotta} />
            </View>
          )}

          <View style={styles.previewInfo}>
            <Text style={styles.previewName} numberOfLines={1}>
              {pendingAttachment.name}
            </Text>
            <Text style={styles.previewMeta}>
              {pendingAttachment.kind} · {formatFileSize(pendingAttachment.size)}
            </Text>
          </View>

          <TouchableOpacity
            style={styles.clearAttachmentButton}
            onPress={onClearAttachment}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
            <CloseIcon size={13} color={Colors.ink600} />
          </TouchableOpacity>
        </View>
      )}

      {/* ChatGPT-Style Unified Single-Line Capsule Pill */}
      <View
        ref={inputRowRef}
        collapsable={false}
        style={[
          styles.capsulePill,
          isFocused && styles.capsulePillFocused,
        ]}>
        <View ref={attachmentRef} collapsable={false}>
          <TouchableOpacity
            style={styles.plusButton}
            onPress={onOpenAttachmentSheet}
            activeOpacity={0.75}
            accessibilityRole="button"
            accessibilityLabel="Attach a report or photo">
            <PlusIcon size={20} color={Colors.ink800} />
          </TouchableOpacity>
        </View>

        <TextInput
          style={styles.textInput}
          placeholder="Ask a health question..."
          placeholderTextColor={Colors.ink400}
          value={inputText}
          onChangeText={setInputText}
          onFocus={() => setIsFocused(true)}
          onBlur={() => setIsFocused(false)}
          onContentSizeChange={() => onInputHeightChange?.()}
          submitBehavior="newline"
          autoCapitalize="sentences"
          multiline
        />

        <TouchableOpacity
          style={[
            styles.sendButton,
            !canSend && styles.sendButtonDisabled,
          ]}
          onPress={handleSend}
          disabled={!canSend}
          activeOpacity={0.85}
          accessibilityRole="button"
          accessibilityLabel="Send health question">
          <SendIcon
            size={16}
            color={canSend ? '#ffffff' : Colors.ink500}
          />
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: 'transparent',
    paddingHorizontal: 14,
    paddingTop: 4,
  },
  previewContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: Colors.paper,
    borderWidth: 1,
    borderColor: Colors.borderSubtle,
    borderRadius: Radii.md,
    padding: 8,
    marginBottom: 8,
    ...Shadows.subtle,
  },
  previewThumb: {
    width: 36,
    height: 36,
    borderRadius: 8,
  },
  previewDocIcon: {
    width: 36,
    height: 36,
    borderRadius: 8,
    backgroundColor: Colors.terracottaSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  previewInfo: {
    flex: 1,
  },
  previewName: {
    fontFamily: Fonts.sansSemiBold,
    fontSize: 13,
    color: Colors.ink900,
  },
  previewMeta: {
    fontFamily: Fonts.sans,
    fontSize: 11,
    color: Colors.ink500,
    marginTop: 1,
  },
  clearAttachmentButton: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: Colors.sand100,
    alignItems: 'center',
    justifyContent: 'center',
  },
  capsulePill: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 8,
    backgroundColor: Colors.paper,
    borderWidth: 1.5,
    borderColor: Colors.borderSubtle,
    borderRadius: 27,
    paddingHorizontal: 7,
    paddingVertical: 6,
    minHeight: 52,
    ...Shadows.card,
  },
  capsulePillFocused: {
    borderColor: Colors.terracotta,
    ...Shadows.hover,
  },
  plusButton: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: Colors.sand50,
    borderWidth: 1,
    borderColor: Colors.borderLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textInput: {
    flex: 1,
    fontFamily: Fonts.sansMedium,
    fontSize: 15,
    lineHeight: 20,
    color: Colors.ink900,
    paddingTop: 9,
    paddingBottom: 9,
    paddingHorizontal: 2,
    minHeight: 38,
    maxHeight: 124,
  },
  sendButton: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: Colors.terracotta,
    alignItems: 'center',
    justifyContent: 'center',
    ...Shadows.subtle,
  },
  sendButtonDisabled: {
    backgroundColor: Colors.sand200,
    shadowOpacity: 0,
    elevation: 0,
  },
});
