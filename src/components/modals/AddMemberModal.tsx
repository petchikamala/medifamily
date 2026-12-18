import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Modal,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  TouchableWithoutFeedback,
  Alert,
  Animated,
  PanResponder,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  CameraIcon,
  CloseIcon,
  PhoneIcon,
  UsersIcon,
} from '@/components/common/SvgIcons';
import { Avatar } from '@/components/common/Avatar';
import { VitalsFormSection } from '@/components/profile/VitalsFormSection';
import { Colors, Fonts, Radii, Shadows } from '@/constants/theme';
import { FamilyMember, MemberRelation } from '@/types';
import { pickPhotoFromGallery, takePhoto } from '@/services/mediaPicker';
import { ModalToastHost, useToast } from '@/components/common/Toast';
import { validateVitals } from '@/utils/vitalsValidation';

const RELATIONS: MemberRelation[] = [
  'Mother',
  'Father',
  'Spouse',
  'Child',
  'Sibling',
  'Other',
];

export interface MemberFormPayload {
  name: string;
  relation: MemberRelation;
  phone: string;
  expoPushToken: string;
  age: string;
  height: string;
  weight: string;
  bloodGroup: string;
  existingDiseases: string;
  photo?: string;
}

interface AddMemberModalProps {
  visible: boolean;
  editingMember?: FamilyMember | null;
  editingIndex?: number | null;
  onClose: () => void;
  onSaveMember: (payload: MemberFormPayload) => Promise<void>;
}

export function AddMemberModal({
  visible,
  editingMember,
  editingIndex,
  onClose,
  onSaveMember,
}: AddMemberModalProps) {
  const sheetKey = editingMember
    ? `edit_${editingIndex ?? 'x'}_${editingMember.n}`
    : `add_${visible ? 'open' : 'closed'}`;

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent
      statusBarTranslucent
      onRequestClose={onClose}>
      {visible ? (
        <MemberSheetContent
          key={sheetKey}
          editingMember={editingMember}
          onClose={onClose}
          onSaveMember={onSaveMember}
        />
      ) : null}
    </Modal>
  );
}

interface MemberSheetContentProps {
  editingMember?: FamilyMember | null;
  onClose: () => void;
  onSaveMember: (payload: MemberFormPayload) => Promise<void>;
}

function MemberSheetContent({
  editingMember,
  onClose,
  onSaveMember,
}: MemberSheetContentProps) {
  const insets = useSafeAreaInsets();
  const { showToast } = useToast();
  const isEditing = Boolean(editingMember);
  const isPrimary = editingMember?.r === 'You';

  const [memberName, setMemberName] = useState(editingMember?.n || '');
  const [relation, setRelation] = useState<MemberRelation>(
    editingMember?.r || 'Mother'
  );
  const [phone, setPhone] = useState(editingMember?.phone || '');
  const [photoUri, setPhotoUri] = useState<string | undefined>(
    editingMember?.photo
  );
  const [age, setAge] = useState(editingMember?.age || '');
  const [height, setHeight] = useState(editingMember?.height || '');
  const [weight, setWeight] = useState(editingMember?.weight || '');
  const [bloodGroup, setBloodGroup] = useState(editingMember?.bloodGroup || '');
  const [existingDiseases, setExistingDiseases] = useState(
    editingMember?.existingDiseases || ''
  );
  const [showVitalsErrors, setShowVitalsErrors] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const translateY = useState(() => new Animated.Value(0))[0];
  const [isScrollAtTop, setIsScrollAtTop] = useState(true);

  const [handlePanResponder, headerPanResponder, sheetPanResponder] = useMemo(() => {
    const handleRelease = (dy: number, vy: number) => {
      if (dy > 75 || vy > 0.6) {
        Animated.timing(translateY, {
          toValue: 650,
          duration: 180,
          useNativeDriver: true,
        }).start(() => {
          onClose();
        });
      } else {
        Animated.spring(translateY, {
          toValue: 0,
          useNativeDriver: true,
          bounciness: 5,
        }).start();
      }
    };

    const createDismissResponder = (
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
      createDismissResponder(true, 3),
      createDismissResponder(false, 6),
      createDismissResponder(false, 12, true),
    ];
  }, [translateY, onClose, isScrollAtTop]);

  const handlePickPhoto = () => {
    Alert.alert(
      'Member Profile Photo',
      'Choose a photo source for this family member',
      [
        {
          text: 'Choose from Gallery',
          onPress: async () => {
            try {
              const att = await pickPhotoFromGallery();
              if (att?.uri) {
                setPhotoUri(att.uri);
              } else {
                showToast('No photo selected');
              }
            } catch {
              showToast('Could not open photo gallery');
            }
          },
        },
        {
          text: 'Take a Photo',
          onPress: async () => {
            try {
              const att = await takePhoto();
              if (att?.uri) {
                setPhotoUri(att.uri);
              } else {
                showToast('Camera capture cancelled');
              }
            } catch {
              showToast('Could not open camera');
            }
          },
        },
        ...(photoUri
          ? [
              {
                text: 'Reset to Default',
                style: 'destructive' as const,
                onPress: () => setPhotoUri(undefined),
              },
            ]
          : []),
        { text: 'Cancel', style: 'cancel' },
      ]
    );
  };

  const handleSave = async () => {
    if (!memberName.trim()) {
      showToast('Please enter the family member’s name.');
      return;
    }

    const vitalsCheck = validateVitals({ age, height, weight });
    setShowVitalsErrors(true);
    if (vitalsCheck.hasError) {
      showToast(vitalsCheck.firstError);
      return;
    }

    setIsSaving(true);
    try {
      await onSaveMember({
        name: memberName.trim(),
        relation: isPrimary ? 'You' : relation,
        phone: phone.trim(),
        expoPushToken: editingMember?.expoPushToken || '',
        age: age.trim(),
        height: height.trim(),
        weight: weight.trim(),
        bloodGroup: bloodGroup.trim(),
        existingDiseases: existingDiseases.trim() || 'None',
        photo: photoUri,
      });
      onClose();
      showToast(
        isEditing
          ? `Updated ${memberName.trim()}’s details`
          : `Added ${memberName.trim()} to Family Members`
      );
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.overlay}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <TouchableWithoutFeedback onPress={onClose}>
        <View style={styles.scrim} />
      </TouchableWithoutFeedback>

      <Animated.View
        style={[styles.sheet, { transform: [{ translateY }] }]}
        {...sheetPanResponder.panHandlers}>
        {/* Grab Handle Drag Zone */}
        <View style={styles.dragZone} {...handlePanResponder.panHandlers}>
          <View style={styles.grabHandle} />
        </View>

        {/* Sheet Header */}
        <View style={styles.sheetHeader} {...headerPanResponder.panHandlers}>
          <View style={styles.headerTitles}>
            <Text style={styles.sheetTitle}>
              {isEditing ? 'Edit Family Member' : 'Add Family Member'}
            </Text>
            <Text style={styles.sheetSubtitle}>
              {isEditing
                ? 'Update profile details, vitals & medical history'
                : 'Create a dedicated health vault profile'}
            </Text>
          </View>
          <TouchableOpacity
            style={styles.closeButton}
            onPress={onClose}
            accessibilityRole="button"
            accessibilityLabel="Close bottom sheet">
            <CloseIcon size={17} color={Colors.ink800} />
          </TouchableOpacity>
        </View>

        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          onScroll={e => {
            const atTop = e.nativeEvent.contentOffset.y <= 2;
            setIsScrollAtTop(prev => (prev === atTop ? prev : atTop));
          }}
          scrollEventThrottle={16}
          showsVerticalScrollIndicator={false}>
          {/* Card 1: Member Identity */}
          <View style={styles.identityCard}>
            <View style={styles.cardHeader}>
              <View style={styles.headerIconBadge}>
                <UsersIcon size={18} color={Colors.terracotta} />
              </View>
              <View style={styles.headerTextWrap}>
                <Text style={styles.cardTitle}>Member Identity</Text>
                <Text style={styles.cardSubtitle}>
                  Photo, name and relationship in your family
                </Text>
              </View>
            </View>

            {/* Profile Photo Picker */}
            <TouchableOpacity
              style={styles.photoPickerRow}
              onPress={handlePickPhoto}
              activeOpacity={0.8}>
              <View style={styles.avatarEditWrap}>
                <Avatar
                  relation={isPrimary ? 'You' : relation}
                  name={memberName || relation}
                  photoUrl={photoUri}
                  size={54}
                  radius={17}
                />
                <View style={styles.cameraBadge}>
                  <CameraIcon size={10} color="#ffffff" />
                </View>
              </View>
              <View style={styles.photoPickerInfo}>
                <Text style={styles.photoPickerTitle}>
                  {photoUri ? 'Custom Photo Selected' : 'Profile Image'}
                </Text>
                <Text style={styles.photoPickerSub}>
                  Tap to upload from gallery or take a photo
                </Text>
              </View>
              <View style={styles.photoPickerPill}>
                <Text style={styles.photoPickerPillText}>
                  {photoUri ? 'Change' : 'Add'}
                </Text>
              </View>
            </TouchableOpacity>

            <View style={styles.fieldGroup}>
              <Text style={styles.fieldLabel}>Full Name</Text>
              <TextInput
                style={styles.inputBox}
                placeholder="e.g. Priya, Grandma, Rohit"
                placeholderTextColor={Colors.ink400}
                value={memberName}
                onChangeText={setMemberName}
              />
            </View>

            <View style={styles.fieldGroup}>
              <Text style={styles.fieldLabel}>Emergency Phone Number</Text>
              <View style={styles.phoneInputRow}>
                <PhoneIcon size={16} color={Colors.terracotta} />
                <TextInput
                  style={styles.phoneTextInput}
                  placeholder="+91 98765 43210"
                  placeholderTextColor={Colors.ink400}
                  keyboardType="phone-pad"
                  value={phone}
                  onChangeText={setPhone}
                />
              </View>
            </View>

            <View style={[styles.fieldGroup, { marginBottom: 0 }]}>
              <Text style={styles.fieldLabel}>Relationship</Text>
              {isPrimary ? (
                <View style={styles.primaryLockedRow}>
                  <Text style={styles.primaryLockedText}>
                    You (Primary Account)
                  </Text>
                </View>
              ) : (
                <View style={styles.relationsGrid}>
                  {RELATIONS.map(rel => {
                    const active = relation === rel;
                    return (
                      <TouchableOpacity
                        key={rel}
                        style={[
                          styles.relationChip,
                          active && styles.relationChipActive,
                        ]}
                        onPress={() => setRelation(rel)}
                        activeOpacity={0.75}>
                        <Text
                          style={[
                            styles.relationChipText,
                            active && styles.relationChipTextActive,
                          ]}>
                          {rel}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              )}
            </View>
          </View>

          {/* Card 2: Structured Vitals & Checklists */}
          <VitalsFormSection
            title="Health Vitals & Medical History"
            age={age}
            onChangeAge={setAge}
            height={height}
            onChangeHeight={setHeight}
            weight={weight}
            onChangeWeight={setWeight}
            bloodGroup={bloodGroup}
            onChangeBloodGroup={setBloodGroup}
            existingDiseases={existingDiseases}
            onChangeExistingDiseases={setExistingDiseases}
            agePlaceholder="e.g. 58"
            heightPlaceholder="e.g. 158 cm"
            weightPlaceholder="e.g. 62 kg"
            diseasesPlaceholder="e.g. Blood pressure, Arthritis (or 'None')"
            showValidationErrors={showVitalsErrors}
          />
        </ScrollView>

        {/* Bottom Action Footer */}
        <View
          style={[
            styles.footer,
            {
              paddingBottom:
                Platform.OS === 'ios' ? Math.max(insets.bottom, 12) : 12,
            },
          ]}>
          <TouchableOpacity
            style={styles.cancelButton}
            onPress={onClose}
            activeOpacity={0.8}>
            <Text style={styles.cancelButtonText}>Cancel</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.saveButton, isSaving && styles.saveButtonDisabled]}
            onPress={handleSave}
            disabled={isSaving}
            activeOpacity={0.85}>
            <Text style={styles.saveButtonText}>
              {isSaving
                ? 'Saving...'
                : isEditing
                  ? 'Save Changes'
                  : 'Add Family Member'}
            </Text>
          </TouchableOpacity>
        </View>
      </Animated.View>

      <ModalToastHost />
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
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: 'rgba(28, 25, 23, 0.48)',
  },
  sheet: {
    backgroundColor: '#f7f3ed',
    borderTopLeftRadius: Radii.xl,
    borderTopRightRadius: Radii.xl,
    maxHeight: '90%',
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
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: Colors.paper,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderLight,
    paddingHorizontal: 18,
    paddingTop: 8,
    paddingBottom: 14,
  },
  headerTitles: {
    flex: 1,
  },
  sheetTitle: {
    fontFamily: Fonts.serifBold,
    fontSize: 19,
    color: Colors.ink900,
  },
  sheetSubtitle: {
    fontFamily: Fonts.sans,
    fontSize: 12,
    color: Colors.ink500,
    marginTop: 2,
  },
  closeButton: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: Colors.sand100,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scroll: {
    flexGrow: 0,
  },
  scrollContent: {
    padding: 14,
    paddingBottom: 18,
  },
  identityCard: {
    backgroundColor: Colors.paper,
    borderWidth: 1,
    borderColor: Colors.borderLight,
    borderRadius: Radii.lg,
    padding: 16,
    marginBottom: 16,
    ...Shadows.subtle,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingBottom: 14,
    marginBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderLight,
  },
  headerIconBadge: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: Colors.terracottaSoft,
    borderWidth: 1,
    borderColor: '#fed7aa',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTextWrap: {
    flex: 1,
  },
  cardTitle: {
    fontFamily: Fonts.sansBold,
    fontSize: 15,
    color: Colors.ink900,
  },
  cardSubtitle: {
    fontFamily: Fonts.sans,
    fontSize: 11.5,
    color: Colors.ink500,
    marginTop: 2,
  },
  photoPickerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: Colors.sand50,
    borderWidth: 1,
    borderColor: Colors.borderSubtle,
    borderRadius: Radii.md,
    padding: 10,
    marginBottom: 14,
  },
  avatarEditWrap: {
    position: 'relative',
  },
  cameraBadge: {
    position: 'absolute',
    bottom: -2,
    right: -2,
    width: 21,
    height: 21,
    borderRadius: 10.5,
    backgroundColor: Colors.terracotta,
    borderWidth: 2,
    borderColor: '#ffffff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  photoPickerInfo: {
    flex: 1,
  },
  photoPickerTitle: {
    fontFamily: Fonts.sansSemiBold,
    fontSize: 13,
    color: Colors.ink900,
  },
  photoPickerSub: {
    fontFamily: Fonts.sans,
    fontSize: 11,
    color: Colors.ink500,
    marginTop: 1,
  },
  photoPickerPill: {
    backgroundColor: Colors.terracottaSoft,
    borderWidth: 1,
    borderColor: '#fed7aa',
    borderRadius: Radii.full,
    paddingHorizontal: 11,
    paddingVertical: 5,
  },
  photoPickerPillText: {
    fontFamily: Fonts.sansBold,
    fontSize: 11.5,
    color: Colors.terracotta,
  },
  fieldGroup: {
    marginBottom: 14,
  },
  fieldLabel: {
    fontFamily: Fonts.sansSemiBold,
    fontSize: 12.5,
    color: Colors.ink800,
    marginBottom: 6,
  },
  inputBox: {
    backgroundColor: Colors.sand50,
    borderWidth: 1.5,
    borderColor: Colors.borderSubtle,
    borderRadius: Radii.md,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontFamily: Fonts.sansMedium,
    fontSize: 14,
    color: Colors.ink900,
  },
  phoneInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: Colors.sand50,
    borderWidth: 1.5,
    borderColor: Colors.borderSubtle,
    borderRadius: Radii.md,
    paddingHorizontal: 14,
    height: 46,
  },
  phoneTextInput: {
    flex: 1,
    fontFamily: Fonts.sansMedium,
    fontSize: 14,
    color: Colors.ink900,
    paddingVertical: 0,
  },
  fieldHint: {
    fontFamily: Fonts.sans,
    fontSize: 11,
    color: Colors.ink500,
    marginTop: 5,
  },
  primaryLockedRow: {
    backgroundColor: Colors.terracottaSoft,
    borderWidth: 1,
    borderColor: '#fed7aa',
    borderRadius: Radii.md,
    paddingHorizontal: 14,
    paddingVertical: 11,
  },
  primaryLockedText: {
    fontFamily: Fonts.sansSemiBold,
    fontSize: 13.5,
    color: Colors.terracottaDark,
  },
  relationsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  relationChip: {
    width: '31.3%',
    paddingVertical: 9,
    borderRadius: Radii.md,
    backgroundColor: Colors.sand50,
    borderWidth: 1.5,
    borderColor: Colors.borderSubtle,
    alignItems: 'center',
  },
  relationChipActive: {
    backgroundColor: Colors.terracottaSoft,
    borderColor: Colors.terracotta,
  },
  relationChipText: {
    fontFamily: Fonts.sansMedium,
    fontSize: 12.5,
    color: Colors.ink800,
  },
  relationChipTextActive: {
    fontFamily: Fonts.sansBold,
    color: Colors.terracotta,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    alignItems: 'center',
    gap: 10,
    backgroundColor: Colors.paper,
    borderTopWidth: 1,
    borderTopColor: Colors.borderLight,
    paddingHorizontal: 16,
    paddingTop: 10,
    ...Shadows.card,
  },
  cancelButton: {
    backgroundColor: Colors.sand50,
    borderWidth: 1.5,
    borderColor: Colors.borderSubtle,
    borderRadius: Radii.md,
    paddingHorizontal: 18,
    paddingVertical: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelButtonText: {
    fontFamily: Fonts.sansSemiBold,
    fontSize: 13.5,
    color: Colors.ink600,
  },
  saveButton: {
    backgroundColor: Colors.terracotta,
    borderRadius: Radii.md,
    paddingHorizontal: 20,
    paddingVertical: 9.5,
    alignItems: 'center',
    justifyContent: 'center',
    ...Shadows.subtle,
  },
  saveButtonDisabled: {
    opacity: 0.65,
  },
  saveButtonText: {
    fontFamily: Fonts.sansBold,
    fontSize: 13.5,
    color: '#ffffff',
  },
});
