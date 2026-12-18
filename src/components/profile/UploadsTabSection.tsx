import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
} from 'react-native';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import {
  CameraIcon,
  DocumentIcon,
  GalleryIcon,
  PlusIcon,
  ReportsIcon,
} from '@/components/common/SvgIcons';
import { Colors, Fonts, Radii, Shadows } from '@/constants/theme';
import { SavedUpload } from '@/types';
import { useUploads } from '@/context/UploadsContext';
import { useHealthChat } from '@/context/HealthChatContext';
import {
  pickDocument,
  pickPhotoFromGallery,
  takePhoto,
} from '@/services/mediaPicker';
import { formatUploadSize, isImageUpload } from '@/services/uploadStorage';
import { UploadPreviewModal } from '@/components/modals/UploadPreviewModal';
import { useToast } from '@/components/common/Toast';

type UploadFilter = 'all' | 'images' | 'documents';

export function UploadsTabSection() {
  const { uploads, saveUpload, deleteUpload, queueUploadForChat } = useUploads();
  const { members, activePatientIndex, startNewChat } = useHealthChat();
  const { showToast } = useToast();

  const [filter, setFilter] = useState<UploadFilter>('all');
  const [selectedUpload, setSelectedUpload] = useState<SavedUpload | null>(null);
  const [isUploading, setIsUploading] = useState(false);

  const activeMemberName = members[activePatientIndex]?.n || 'Family';

  const counts = useMemo(() => {
    const images = uploads.filter(u => isImageUpload(u)).length;
    const documents = uploads.length - images;
    return { all: uploads.length, images, documents };
  }, [uploads]);

  const filteredUploads = useMemo(() => {
    if (filter === 'images') {
      return uploads.filter(u => isImageUpload(u));
    }
    if (filter === 'documents') {
      return uploads.filter(u => !isImageUpload(u));
    }
    return uploads;
  }, [filter, uploads]);

  const imageItems = filteredUploads.filter(u => isImageUpload(u));
  const documentItems = filteredUploads.filter(u => !isImageUpload(u));

  const handleUploadPick = async (
    picker: () => ReturnType<typeof pickDocument>,
    successMsg: string
  ) => {
    if (isUploading) return;
    setIsUploading(true);
    try {
      const att = await picker();
      if (att) {
        await saveUpload(att, activeMemberName);
        showToast(successMsg);
      }
    } catch {
      showToast('Upload cancelled or could not read file');
    } finally {
      setIsUploading(false);
    }
  };

  const handleUseInChat = (upload: SavedUpload) => {
    setSelectedUpload(null);
    queueUploadForChat(upload);
    startNewChat();
    router.replace('/' as any);
    showToast(`Attached "${upload.name}" to new chat`);
  };

  return (
    <View>
      {/* Canva-Style Upload Action Banner */}
      <View style={styles.uploadHeroCard}>
        <View style={styles.heroTopRow}>
          <View style={styles.heroIconWrap}>
            <ReportsIcon size={19} color={Colors.terracotta} />
          </View>
          <View style={styles.heroTextWrap}>
            <Text style={styles.heroTitle}>Saved Uploads Vault</Text>
            <Text style={styles.heroSub}>
              {uploads.length === 0
                ? 'Upload reports or scans once and view them anytime'
                : `${uploads.length} file${uploads.length === 1 ? '' : 's'} saved permanently on your device`}
            </Text>
          </View>
        </View>

        <TouchableOpacity
          style={styles.primaryUploadBtn}
          onPress={() =>
            handleUploadPick(pickDocument, 'Document saved to Uploads')
          }
          disabled={isUploading}
          activeOpacity={0.85}>
          <PlusIcon size={16} color="#ffffff" />
          <Text style={styles.primaryUploadBtnText}>
            {isUploading ? 'Saving File...' : 'Upload Document or Report'}
          </Text>
        </TouchableOpacity>

        <View style={styles.quickUploadRow}>
          <TouchableOpacity
            style={styles.quickUploadChip}
            onPress={() =>
              handleUploadPick(pickPhotoFromGallery, 'Image saved to Uploads')
            }
            disabled={isUploading}
            activeOpacity={0.8}>
            <GalleryIcon size={15} color={Colors.terracotta} />
            <Text style={styles.quickUploadText}>From Gallery</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.quickUploadChip}
            onPress={() => handleUploadPick(takePhoto, 'Photo saved to Uploads')}
            disabled={isUploading}
            activeOpacity={0.8}>
            <CameraIcon size={15} color={Colors.terracotta} />
            <Text style={styles.quickUploadText}>Scan / Camera</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Filter Bar (All / Images / Documents) */}
      <View style={styles.filterRow}>
        {(
          [
            { id: 'all', label: `All (${counts.all})` },
            { id: 'images', label: `Images (${counts.images})` },
            { id: 'documents', label: `Docs (${counts.documents})` },
          ] as { id: UploadFilter; label: string }[]
        ).map(tab => {
          const active = filter === tab.id;
          return (
            <TouchableOpacity
              key={tab.id}
              style={[styles.filterPill, active && styles.filterPillActive]}
              onPress={() => setFilter(tab.id)}
              activeOpacity={0.8}>
              <Text
                style={[
                  styles.filterPillText,
                  active && styles.filterPillTextActive,
                ]}>
                {tab.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {/* Empty State */}
      {filteredUploads.length === 0 ? (
        <View style={styles.emptyCard}>
          <View style={styles.emptyIconCircle}>
            <DocumentIcon size={26} color={Colors.terracotta} />
          </View>
          <Text style={styles.emptyTitle}>No saved uploads yet</Text>
          <Text style={styles.emptySubtitle}>
            Any prescriptions, lab reports, or photos you upload here or attach
            in Dr. Aarav AI chat will appear here permanently for easy viewing.
          </Text>
        </View>
      ) : (
        <>
          {/* Images Grid (Canva-style 2-column thumbnails) */}
          {imageItems.length > 0 && (
            <View style={styles.sectionBlock}>
              <Text style={styles.sectionHeading}>Images & Scans</Text>
              <View style={styles.gridWrap}>
                {imageItems.map(item => (
                  <TouchableOpacity
                    key={item.id}
                    style={styles.gridCard}
                    onPress={() => setSelectedUpload(item)}
                    activeOpacity={0.85}>
                    <View style={styles.gridThumbWrap}>
                      {item.uri ? (
                        <Image
                          source={{ uri: item.uri }}
                          style={styles.gridThumb}
                          contentFit="cover"
                        />
                      ) : (
                        <GalleryIcon size={24} color={Colors.terracotta} />
                      )}
                    </View>
                    <View style={styles.gridMeta}>
                      <Text style={styles.gridName} numberOfLines={1}>
                        {item.name}
                      </Text>
                      <Text style={styles.gridSub} numberOfLines={1}>
                        {formatUploadSize(item.size)} ·{' '}
                        {new Date(item.uploadedAt).toLocaleDateString()}
                      </Text>
                    </View>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          )}

          {/* Documents List */}
          {documentItems.length > 0 && (
            <View style={styles.sectionBlock}>
              <Text style={styles.sectionHeading}>Documents & Reports</Text>
              {documentItems.map(item => {
                const ext =
                  item.name.split('.').pop()?.toUpperCase().slice(0, 4) ||
                  'DOC';
                return (
                  <TouchableOpacity
                    key={item.id}
                    style={styles.docRowCard}
                    onPress={() => setSelectedUpload(item)}
                    activeOpacity={0.82}>
                    <View style={styles.docTypeBadge}>
                      <Text style={styles.docTypeBadgeText}>{ext}</Text>
                    </View>
                    <View style={styles.docInfo}>
                      <Text style={styles.docName} numberOfLines={1}>
                        {item.name}
                      </Text>
                      <Text style={styles.docMeta} numberOfLines={1}>
                        {item.memberName || 'Family'} ·{' '}
                        {formatUploadSize(item.size)} ·{' '}
                        {new Date(item.uploadedAt).toLocaleDateString()}
                      </Text>
                    </View>
                    <View style={styles.viewChip}>
                      <Text style={styles.viewChipText}>View</Text>
                    </View>
                  </TouchableOpacity>
                );
              })}
            </View>
          )}
        </>
      )}

      {/* Preview / Open / Delete Modal */}
      <UploadPreviewModal
        upload={selectedUpload}
        onClose={() => setSelectedUpload(null)}
        onDelete={deleteUpload}
        onUseInChat={handleUseInChat}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  uploadHeroCard: {
    backgroundColor: Colors.paper,
    borderWidth: 1,
    borderColor: Colors.borderLight,
    borderRadius: Radii.lg,
    padding: 15,
    marginBottom: 12,
    ...Shadows.card,
  },
  heroTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    marginBottom: 13,
  },
  heroIconWrap: {
    width: 40,
    height: 40,
    borderRadius: 13,
    backgroundColor: Colors.terracottaSoft,
    borderWidth: 1,
    borderColor: '#fed7aa',
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroTextWrap: {
    flex: 1,
  },
  heroTitle: {
    fontFamily: Fonts.serifBold,
    fontSize: 16,
    color: Colors.ink900,
  },
  heroSub: {
    fontFamily: Fonts.sans,
    fontSize: 12,
    color: Colors.ink500,
    marginTop: 1,
  },
  primaryUploadBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    backgroundColor: Colors.terracotta,
    borderRadius: Radii.md,
    paddingVertical: 12,
    marginBottom: 9,
    ...Shadows.subtle,
  },
  primaryUploadBtnText: {
    fontFamily: Fonts.sansBold,
    fontSize: 13.5,
    color: '#ffffff',
  },
  quickUploadRow: {
    flexDirection: 'row',
    gap: 8,
  },
  quickUploadChip: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: Colors.sand50,
    borderWidth: 1,
    borderColor: Colors.borderSubtle,
    borderRadius: Radii.md,
    paddingVertical: 9,
  },
  quickUploadText: {
    fontFamily: Fonts.sansSemiBold,
    fontSize: 12,
    color: Colors.terracotta,
  },
  filterRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 14,
  },
  filterPill: {
    flex: 1,
    backgroundColor: Colors.paper,
    borderWidth: 1,
    borderColor: Colors.borderSubtle,
    borderRadius: Radii.full,
    paddingVertical: 7,
    alignItems: 'center',
  },
  filterPillActive: {
    backgroundColor: Colors.terracottaSoft,
    borderColor: Colors.terracotta,
  },
  filterPillText: {
    fontFamily: Fonts.sansSemiBold,
    fontSize: 12,
    color: Colors.ink500,
  },
  filterPillTextActive: {
    fontFamily: Fonts.sansBold,
    color: Colors.terracotta,
  },
  emptyCard: {
    backgroundColor: Colors.paper,
    borderWidth: 1,
    borderColor: Colors.borderLight,
    borderRadius: Radii.lg,
    paddingVertical: 28,
    paddingHorizontal: 20,
    alignItems: 'center',
    ...Shadows.subtle,
  },
  emptyIconCircle: {
    width: 54,
    height: 54,
    borderRadius: 18,
    backgroundColor: Colors.terracottaSoft,
    borderWidth: 1,
    borderColor: '#fed7aa',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  emptyTitle: {
    fontFamily: Fonts.serifBold,
    fontSize: 16,
    color: Colors.ink900,
    marginBottom: 5,
  },
  emptySubtitle: {
    fontFamily: Fonts.sans,
    fontSize: 12.5,
    color: Colors.ink500,
    textAlign: 'center',
    lineHeight: 18,
  },
  sectionBlock: {
    marginBottom: 14,
  },
  sectionHeading: {
    fontFamily: Fonts.sansBold,
    fontSize: 12.5,
    color: Colors.ink500,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 8,
    paddingHorizontal: 2,
  },
  gridWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 10,
  },
  gridCard: {
    width: '48.3%',
    backgroundColor: Colors.paper,
    borderWidth: 1,
    borderColor: Colors.borderLight,
    borderRadius: Radii.md,
    overflow: 'hidden',
    ...Shadows.subtle,
  },
  gridThumbWrap: {
    height: 112,
    backgroundColor: Colors.sand50,
    alignItems: 'center',
    justifyContent: 'center',
  },
  gridThumb: {
    width: '100%',
    height: '100%',
  },
  gridMeta: {
    padding: 9,
  },
  gridName: {
    fontFamily: Fonts.sansBold,
    fontSize: 12.5,
    color: Colors.ink900,
  },
  gridSub: {
    fontFamily: Fonts.sans,
    fontSize: 10.5,
    color: Colors.ink500,
    marginTop: 2,
  },
  docRowCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    backgroundColor: Colors.paper,
    borderWidth: 1,
    borderColor: Colors.borderLight,
    borderRadius: Radii.md,
    padding: 12,
    marginBottom: 8,
    ...Shadows.subtle,
  },
  docTypeBadge: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: Colors.terracottaSoft,
    borderWidth: 1,
    borderColor: '#fed7aa',
    alignItems: 'center',
    justifyContent: 'center',
  },
  docTypeBadgeText: {
    fontFamily: Fonts.sansBold,
    fontSize: 10.5,
    color: Colors.terracotta,
  },
  docInfo: {
    flex: 1,
  },
  docName: {
    fontFamily: Fonts.sansBold,
    fontSize: 13.5,
    color: Colors.ink900,
  },
  docMeta: {
    fontFamily: Fonts.sans,
    fontSize: 11.5,
    color: Colors.ink500,
    marginTop: 2,
  },
  viewChip: {
    backgroundColor: Colors.sand50,
    borderWidth: 1,
    borderColor: Colors.borderSubtle,
    borderRadius: Radii.full,
    paddingHorizontal: 11,
    paddingVertical: 5,
  },
  viewChipText: {
    fontFamily: Fonts.sansBold,
    fontSize: 11.5,
    color: Colors.terracotta,
  },
});
