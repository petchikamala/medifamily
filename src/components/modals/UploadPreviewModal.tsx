import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  ScrollView,
  Alert,
} from 'react-native';
import { Image } from 'expo-image';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  CloseIcon,
  DocumentIcon,
  ReportsIcon,
  TrashIcon,
} from '@/components/common/SvgIcons';
import { Colors, Fonts, Radii, Shadows } from '@/constants/theme';
import { SavedUpload } from '@/types';
import {
  formatUploadSize,
  isImageUpload,
  openUploadFile,
  readTextUploadPreview,
} from '@/services/uploadStorage';
import { ModalToastHost, useToast } from '@/components/common/Toast';

interface UploadPreviewModalProps {
  upload: SavedUpload | null;
  onClose: () => void;
  onDelete: (id: string) => Promise<void>;
  onUseInChat: (upload: SavedUpload) => void;
}

export function UploadPreviewModal({
  upload,
  onClose,
  onDelete,
  onUseInChat,
}: UploadPreviewModalProps) {
  return (
    <Modal
      visible={Boolean(upload)}
      animationType="fade"
      transparent
      statusBarTranslucent
      onRequestClose={onClose}>
      {upload ? (
        <UploadPreviewContent
          key={upload.id}
          upload={upload}
          onClose={onClose}
          onDelete={onDelete}
          onUseInChat={onUseInChat}
        />
      ) : null}
    </Modal>
  );
}

function UploadPreviewContent({
  upload,
  onClose,
  onDelete,
  onUseInChat,
}: {
  upload: SavedUpload;
  onClose: () => void;
  onDelete: (id: string) => Promise<void>;
  onUseInChat: (upload: SavedUpload) => void;
}) {
  const insets = useSafeAreaInsets();
  const { showToast } = useToast();
  const isImage = isImageUpload(upload);
  const isTextFile =
    upload.mimeType?.startsWith('text/') || /\.txt$/i.test(upload.name);

  const [textContent, setTextContent] = useState<string | null>(null);

  useEffect(() => {
    if (!isTextFile || !upload.uri) return;
    let active = true;
    readTextUploadPreview(upload.uri).then(txt => {
      if (active && txt !== null) {
        setTextContent(txt);
      }
    });
    return () => {
      active = false;
    };
  }, [isTextFile, upload.uri]);

  const handleOpenExternal = async () => {
    const result = await openUploadFile(upload);
    if (result === 'unavailable') {
      showToast('No viewer available on this platform for this file');
    }
  };

  const handleDeletePress = () => {
    Alert.alert(
      'Delete Saved File',
      `Remove "${upload.name}" permanently from your Uploads vault?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            await onDelete(upload.id);
            onClose();
            showToast('File removed from Uploads');
          },
        },
      ]
    );
  };

  const extLabel =
    upload.name.split('.').pop()?.toUpperCase().slice(0, 5) || 'FILE';

  return (
    <View
      style={[
        styles.overlay,
        {
          paddingTop: insets.top + 16,
          paddingBottom: Math.max(insets.bottom, 18),
        },
      ]}>
      <View style={styles.card}>
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.headerTextWrap}>
            <Text style={styles.title} numberOfLines={1}>
              {upload.name}
            </Text>
            <Text style={styles.subtitle}>
              {upload.kind} · {formatUploadSize(upload.size)} ·{' '}
              {new Date(upload.uploadedAt).toLocaleDateString()}
            </Text>
          </View>

          <TouchableOpacity
            style={styles.closeBtn}
            onPress={onClose}
            accessibilityLabel="Close preview">
            <CloseIcon size={17} color={Colors.ink800} />
          </TouchableOpacity>
        </View>

        {/* Preview Body */}
        <ScrollView
          style={styles.bodyScroll}
          contentContainerStyle={styles.bodyContent}
          showsVerticalScrollIndicator={false}>
          {isImage && upload.uri ? (
            <View style={styles.imageFrame}>
              <Image
                source={{ uri: upload.uri }}
                style={styles.previewImage}
                contentFit="contain"
              />
            </View>
          ) : isTextFile && textContent !== null ? (
            <View style={styles.textPreviewBox}>
              <Text style={styles.textPreviewBody}>{textContent}</Text>
            </View>
          ) : (
            <View style={styles.docPreviewBox}>
              <View style={styles.docBadgeLarge}>
                <ReportsIcon size={34} color={Colors.terracotta} />
              </View>
              <View style={styles.extPill}>
                <Text style={styles.extPillText}>{extLabel}</Text>
              </View>
              <Text style={styles.docPreviewTitle} numberOfLines={2}>
                {upload.name}
              </Text>
              <Text style={styles.docPreviewHint}>
                Saved permanently in your MediFamily Uploads vault. Tap below to
                view in your device’s document reader or analyze with Dr. Aarav
                AI.
              </Text>
              <TouchableOpacity
                style={styles.openExternalBtn}
                onPress={handleOpenExternal}
                activeOpacity={0.85}>
                <DocumentIcon size={16} color="#ffffff" />
                <Text style={styles.openExternalBtnText}>
                  Open / View Document
                </Text>
              </TouchableOpacity>
            </View>
          )}

          {/* Metadata Strip */}
          <View style={styles.metaStrip}>
            <View style={styles.metaCell}>
              <Text style={styles.metaLabel}>Member</Text>
              <Text style={styles.metaValue} numberOfLines={1}>
                {upload.memberName || 'Family'}
              </Text>
            </View>
            <View style={styles.metaDivider} />
            <View style={styles.metaCell}>
              <Text style={styles.metaLabel}>Storage</Text>
              <Text style={styles.metaValue}>
                {upload.isPermanent ? 'Saved Locally' : 'Linked'}
              </Text>
            </View>
          </View>
        </ScrollView>

        {/* Action Footer */}
        <View style={styles.footer}>
          <TouchableOpacity
            style={styles.deleteBtn}
            onPress={handleDeletePress}
            activeOpacity={0.8}
            accessibilityLabel="Delete uploaded file">
            <TrashIcon size={16} color={Colors.alert} />
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.shareBtn}
            onPress={handleOpenExternal}
            activeOpacity={0.8}>
            <Text style={styles.shareBtnText}>Open / Share</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.askAiBtn}
            onPress={() => onUseInChat(upload)}
            activeOpacity={0.85}>
            <Text style={styles.askAiBtnText}>Ask AI</Text>
          </TouchableOpacity>
        </View>
      </View>

      <ModalToastHost />
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(28, 25, 23, 0.72)',
    justifyContent: 'center',
    paddingHorizontal: 16,
  },
  card: {
    backgroundColor: Colors.paper,
    borderRadius: Radii.xl,
    maxHeight: '86%',
    overflow: 'hidden',
    ...Shadows.modal,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    paddingHorizontal: 18,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderLight,
  },
  headerTextWrap: {
    flex: 1,
  },
  title: {
    fontFamily: Fonts.serifBold,
    fontSize: 16,
    color: Colors.ink900,
  },
  subtitle: {
    fontFamily: Fonts.sans,
    fontSize: 11.5,
    color: Colors.ink500,
    marginTop: 2,
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: Colors.sand100,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bodyScroll: {
    flexGrow: 0,
  },
  bodyContent: {
    padding: 16,
  },
  imageFrame: {
    backgroundColor: Colors.sand50,
    borderRadius: Radii.lg,
    borderWidth: 1,
    borderColor: Colors.borderSubtle,
    height: 290,
    overflow: 'hidden',
    marginBottom: 12,
  },
  previewImage: {
    width: '100%',
    height: '100%',
  },
  textPreviewBox: {
    backgroundColor: Colors.sand50,
    borderWidth: 1,
    borderColor: Colors.borderSubtle,
    borderRadius: Radii.md,
    padding: 14,
    marginBottom: 12,
  },
  textPreviewBody: {
    fontFamily: Fonts.sans,
    fontSize: 13,
    color: Colors.ink800,
    lineHeight: 19,
  },
  docPreviewBox: {
    backgroundColor: Colors.sand50,
    borderWidth: 1,
    borderColor: Colors.borderSubtle,
    borderRadius: Radii.lg,
    padding: 20,
    alignItems: 'center',
    marginBottom: 12,
  },
  docBadgeLarge: {
    width: 66,
    height: 66,
    borderRadius: 20,
    backgroundColor: Colors.terracottaSoft,
    borderWidth: 1,
    borderColor: '#fed7aa',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  extPill: {
    backgroundColor: Colors.terracottaSoft,
    borderRadius: Radii.full,
    paddingHorizontal: 10,
    paddingVertical: 3,
    marginBottom: 8,
  },
  extPillText: {
    fontFamily: Fonts.sansBold,
    fontSize: 10.5,
    color: Colors.terracotta,
  },
  docPreviewTitle: {
    fontFamily: Fonts.sansBold,
    fontSize: 14.5,
    color: Colors.ink900,
    textAlign: 'center',
    marginBottom: 6,
  },
  docPreviewHint: {
    fontFamily: Fonts.sans,
    fontSize: 12,
    color: Colors.ink500,
    textAlign: 'center',
    lineHeight: 17.5,
    marginBottom: 14,
  },
  openExternalBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    backgroundColor: Colors.terracotta,
    borderRadius: Radii.md,
    paddingHorizontal: 16,
    paddingVertical: 11,
  },
  openExternalBtnText: {
    fontFamily: Fonts.sansBold,
    fontSize: 13.5,
    color: '#ffffff',
  },
  metaStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.sand50,
    borderWidth: 1,
    borderColor: Colors.borderLight,
    borderRadius: Radii.md,
    paddingVertical: 10,
  },
  metaCell: {
    flex: 1,
    alignItems: 'center',
    paddingHorizontal: 8,
  },
  metaDivider: {
    width: 1,
    height: 24,
    backgroundColor: Colors.borderLight,
  },
  metaLabel: {
    fontFamily: Fonts.sansSemiBold,
    fontSize: 10.5,
    color: Colors.ink500,
    textTransform: 'uppercase',
  },
  metaValue: {
    fontFamily: Fonts.sansBold,
    fontSize: 12.5,
    color: Colors.ink900,
    marginTop: 2,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderTopWidth: 1,
    borderTopColor: Colors.borderLight,
    backgroundColor: Colors.paper,
  },
  deleteBtn: {
    width: 42,
    height: 42,
    borderRadius: Radii.md,
    backgroundColor: Colors.alertSoft,
    borderWidth: 1,
    borderColor: Colors.alertBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  shareBtn: {
    flex: 1,
    backgroundColor: Colors.sand100,
    borderWidth: 1,
    borderColor: Colors.borderSubtle,
    borderRadius: Radii.md,
    paddingVertical: 11,
    alignItems: 'center',
  },
  shareBtnText: {
    fontFamily: Fonts.sansSemiBold,
    fontSize: 13,
    color: Colors.ink800,
  },
  askAiBtn: {
    flex: 1,
    backgroundColor: Colors.terracotta,
    borderRadius: Radii.md,
    paddingVertical: 11,
    alignItems: 'center',
  },
  askAiBtnText: {
    fontFamily: Fonts.sansBold,
    fontSize: 13,
    color: '#ffffff',
  },
});
