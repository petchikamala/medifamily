import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  TouchableWithoutFeedback,
  ScrollView,
} from 'react-native';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  CameraIcon,
  GalleryIcon,
  DocumentIcon,
} from '@/components/common/SvgIcons';
import { Colors, Fonts, Radii, Shadows } from '@/constants/theme';
import { Attachment, SavedUpload } from '@/types';
import {
  takePhoto,
  pickPhotoFromGallery,
  pickDocument,
} from '@/services/mediaPicker';
import { useUploads } from '@/context/UploadsContext';
import { useHealthChat } from '@/context/HealthChatContext';
import { isImageUpload } from '@/services/uploadStorage';
import { ModalToastHost, useToast } from '@/components/common/Toast';

interface AttachmentSheetProps {
  visible: boolean;
  onClose: () => void;
  onAttachmentSelected: (att: Attachment) => void;
}

export function AttachmentSheet({
  visible,
  onClose,
  onAttachmentSelected,
}: AttachmentSheetProps) {
  const insets = useSafeAreaInsets();
  const { uploads, saveUpload } = useUploads();
  const { members, activePatientIndex } = useHealthChat();
  const { showToast } = useToast();

  const activeMemberName = members[activePatientIndex]?.n || 'Family';

  const handlePickedAttachment = async (
    picker: () => Promise<Attachment | null>,
    successMsg: string,
    cancelMsg: string
  ) => {
    onClose();
    try {
      const att = await picker();
      if (att) {
        const saved = await saveUpload(att, activeMemberName);
        onAttachmentSelected(saved);
        showToast(successMsg);
      }
    } catch {
      showToast(cancelMsg);
    }
  };

  const handleSelectSavedUpload = (item: SavedUpload) => {
    onClose();
    onAttachmentSelected(item);
    showToast(`Attached "${item.name}" from Uploads`);
  };

  const handleViewAllUploads = () => {
    onClose();
    router.push({
      pathname: '/(app)/profile' as any,
      params: { tab: 'uploads' },
    });
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent
      statusBarTranslucent
      onRequestClose={onClose}>
      <View style={styles.overlay}>
        <TouchableWithoutFeedback onPress={onClose}>
          <View style={styles.scrim} />
        </TouchableWithoutFeedback>

        <View
          style={[
            styles.sheet,
            { paddingBottom: Math.max(insets.bottom, 20) },
          ]}>
          <View style={styles.grabHandle} />

          <Text style={styles.sheetTitle}>Add Attachment</Text>
          <Text style={styles.sheetSubtitle}>
            Uploads are automatically saved permanently in your Uploads tab
          </Text>

          <View style={styles.tilesRow}>
            {/* Camera */}
            <TouchableOpacity
              style={styles.tile}
              onPress={() =>
                handlePickedAttachment(
                  takePhoto,
                  'Photo captured & saved to Uploads!',
                  'Camera access cancelled'
                )
              }
              activeOpacity={0.75}>
              <View style={styles.iconCircle}>
                <CameraIcon size={24} color={Colors.terracotta} />
              </View>
              <Text style={styles.tileLabel}>Camera</Text>
            </TouchableOpacity>

            {/* Photos */}
            <TouchableOpacity
              style={styles.tile}
              onPress={() =>
                handlePickedAttachment(
                  pickPhotoFromGallery,
                  'Image attached & saved to Uploads!',
                  'Gallery access cancelled'
                )
              }
              activeOpacity={0.75}>
              <View style={styles.iconCircle}>
                <GalleryIcon size={24} color={Colors.terracotta} />
              </View>
              <Text style={styles.tileLabel}>Photos</Text>
            </TouchableOpacity>

            {/* File */}
            <TouchableOpacity
              style={styles.tile}
              onPress={() =>
                handlePickedAttachment(
                  pickDocument,
                  'Document attached & saved to Uploads!',
                  'Document selection cancelled'
                )
              }
              activeOpacity={0.75}>
              <View style={styles.iconCircle}>
                <DocumentIcon size={24} color={Colors.terracotta} />
              </View>
              <Text style={styles.tileLabel}>Lab File</Text>
            </TouchableOpacity>
          </View>

          {/* Canva-Style Quick Reuse from Saved Uploads */}
          {uploads.length > 0 && (
            <View style={styles.recentSection}>
              <View style={styles.recentHeader}>
                <Text style={styles.recentTitle}>
                  Saved Uploads ({uploads.length})
                </Text>
                <TouchableOpacity onPress={handleViewAllUploads}>
                  <Text style={styles.viewAllLink}>View All</Text>
                </TouchableOpacity>
              </View>

              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.recentStrip}>
                {uploads.slice(0, 10).map(item => {
                  const isImg = isImageUpload(item);
                  return (
                    <TouchableOpacity
                      key={item.id}
                      style={styles.recentCard}
                      onPress={() => handleSelectSavedUpload(item)}
                      activeOpacity={0.8}>
                      <View style={styles.recentThumbWrap}>
                        {isImg && item.uri ? (
                          <Image
                            source={{ uri: item.uri }}
                            style={styles.recentThumb}
                            contentFit="cover"
                          />
                        ) : (
                          <DocumentIcon size={20} color={Colors.terracotta} />
                        )}
                      </View>
                      <Text style={styles.recentName} numberOfLines={1}>
                        {item.name}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>
            </View>
          )}

          <TouchableOpacity
            style={styles.cancelButton}
            onPress={onClose}
            activeOpacity={0.8}>
            <Text style={styles.cancelButtonText}>Cancel</Text>
          </TouchableOpacity>
        </View>

        <ModalToastHost active={visible} />
      </View>
    </Modal>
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
    backgroundColor: 'rgba(28, 25, 23, 0.45)',
  },
  sheet: {
    backgroundColor: Colors.paper,
    borderTopLeftRadius: Radii.xl,
    borderTopRightRadius: Radii.xl,
    paddingTop: 12,
    paddingHorizontal: 20,
    ...Shadows.modal,
  },
  grabHandle: {
    width: 40,
    height: 4.5,
    borderRadius: 2.5,
    backgroundColor: Colors.ink200,
    alignSelf: 'center',
    marginBottom: 16,
  },
  sheetTitle: {
    fontFamily: Fonts.serifBold,
    fontSize: 18,
    color: Colors.ink900,
    textAlign: 'center',
    marginBottom: 4,
  },
  sheetSubtitle: {
    fontFamily: Fonts.sans,
    fontSize: 12.5,
    color: Colors.ink500,
    textAlign: 'center',
    marginBottom: 18,
  },
  tilesRow: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 16,
  },
  tile: {
    flex: 1,
    backgroundColor: Colors.sand50,
    borderWidth: 1.5,
    borderColor: Colors.borderSubtle,
    borderRadius: Radii.lg,
    paddingVertical: 16,
    alignItems: 'center',
    gap: 8,
    ...Shadows.subtle,
  },
  iconCircle: {
    width: 46,
    height: 46,
    borderRadius: 15,
    backgroundColor: Colors.terracottaSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tileLabel: {
    fontFamily: Fonts.sansSemiBold,
    fontSize: 13,
    color: Colors.ink900,
  },
  recentSection: {
    marginBottom: 16,
  },
  recentHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  recentTitle: {
    fontFamily: Fonts.sansBold,
    fontSize: 12.5,
    color: Colors.ink800,
  },
  viewAllLink: {
    fontFamily: Fonts.sansBold,
    fontSize: 12,
    color: Colors.terracotta,
  },
  recentStrip: {
    gap: 8,
  },
  recentCard: {
    width: 82,
    backgroundColor: Colors.sand50,
    borderWidth: 1,
    borderColor: Colors.borderSubtle,
    borderRadius: Radii.md,
    padding: 6,
    alignItems: 'center',
  },
  recentThumbWrap: {
    width: 68,
    height: 52,
    borderRadius: 8,
    backgroundColor: Colors.terracottaSoft,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    marginBottom: 5,
  },
  recentThumb: {
    width: '100%',
    height: '100%',
  },
  recentName: {
    fontFamily: Fonts.sansMedium,
    fontSize: 10.5,
    color: Colors.ink800,
    width: '100%',
    textAlign: 'center',
  },
  cancelButton: {
    backgroundColor: Colors.sand100,
    borderWidth: 1,
    borderColor: Colors.borderSubtle,
    borderRadius: Radii.md,
    paddingVertical: 13,
    alignItems: 'center',
  },
  cancelButtonText: {
    fontFamily: Fonts.sansSemiBold,
    fontSize: 14,
    color: Colors.ink800,
  },
});
