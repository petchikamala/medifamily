import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Image } from 'expo-image';
import { Message } from '@/types';
import { Avatar } from '@/components/common/Avatar';
import { useAuth } from '@/context/AuthContext';
import { useHealthChat } from '@/context/HealthChatContext';
import { DocumentIcon, DoubleCheckIcon } from '@/components/common/SvgIcons';
import { Colors, Fonts, Radii, Shadows } from '@/constants/theme';

interface MessageBubbleProps {
  message: Message;
}

export function MessageBubble({ message }: MessageBubbleProps) {
  const { user } = useAuth();
  const { members, activePatientIndex } = useHealthChat();
  const currentMember = members[activePatientIndex] || members[0];
  const isPrimaryUser = activePatientIndex === 0 || currentMember?.r === 'You';
  const senderName = isPrimaryUser
    ? user.name?.trim() || currentMember?.n || 'User'
    : currentMember?.n || 'Member';
  const senderPhoto = isPrimaryUser
    ? user.photo || currentMember?.photo
    : currentMember?.photo;

  const formatTime = (ts?: number) => {
    if (!ts) return 'Just now';
    return new Date(ts).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
  };

  return (
    <View style={styles.container}>
      <View style={styles.bubbleContent}>
        <View style={styles.bubble}>
          {message.a && (
            <View style={styles.attachmentWrapper}>
              {message.a.uri && message.a.kind !== 'Lab Document' ? (
                <Image
                  source={{ uri: message.a.uri }}
                  style={styles.attachmentImage}
                  contentFit="cover"
                />
              ) : (
                <View style={styles.documentBadge}>
                  <DocumentIcon size={18} color="#ffffff" />
                  <Text style={styles.documentName} numberOfLines={1}>
                    {message.a.name}
                  </Text>
                </View>
              )}
            </View>
          )}

          {Boolean(message.t) && (
            <Text style={styles.messageText}>{message.t}</Text>
          )}
        </View>

        <View style={styles.metaRow}>
          <Text style={styles.timeText}>{formatTime(message.timestamp)}</Text>
          <DoubleCheckIcon size={11} color={Colors.terracotta} />
        </View>
      </View>

      <View style={styles.avatarWrap}>
        <Avatar
          relation={currentMember?.r || 'You'}
          name={senderName}
          photoUrl={senderPhoto}
          size={30}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    alignItems: 'flex-start',
    gap: 8,
    marginVertical: 6,
    paddingHorizontal: 14,
  },
  bubbleContent: {
    maxWidth: '82%',
    alignItems: 'flex-end',
  },
  bubble: {
    backgroundColor: Colors.terracotta,
    borderRadius: Radii.lg,
    borderBottomRightRadius: 4,
    paddingHorizontal: 15,
    paddingVertical: 12,
    ...Shadows.subtle,
  },
  messageText: {
    color: '#ffffff',
    fontFamily: Fonts.sansMedium,
    fontSize: 14.5,
    lineHeight: 21,
  },
  attachmentWrapper: {
    marginBottom: 8,
    borderRadius: Radii.md,
    overflow: 'hidden',
  },
  attachmentImage: {
    width: 200,
    height: 140,
    borderRadius: Radii.md,
  },
  documentBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: Radii.md,
  },
  documentName: {
    color: '#ffffff',
    fontFamily: Fonts.sansSemiBold,
    fontSize: 13,
    maxWidth: 160,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 4,
    marginRight: 4,
  },
  timeText: {
    fontFamily: Fonts.sans,
    fontSize: 11,
    color: Colors.ink400,
  },
  avatarWrap: {
    marginTop: 2,
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: Colors.terracottaSoft,
    borderWidth: 1.5,
    borderColor: '#fed7aa',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
