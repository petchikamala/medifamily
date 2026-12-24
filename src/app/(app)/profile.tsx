import { Avatar } from '@/components/common/Avatar';
import {
  BackIcon,
  CameraIcon,
  EditIcon,
  PhoneIcon,
  PlusIcon,
  ReportsIcon,
  SosShieldIcon,
  UserIcon,
  UsersIcon,
} from '@/components/common/SvgIcons';
import { useToast } from '@/components/common/Toast';
import {
  AddMemberModal,
  MemberFormPayload,
} from '@/components/modals/AddMemberModal';
import { UploadsTabSection } from '@/components/profile/UploadsTabSection';
import { VitalsFormSection } from '@/components/profile/VitalsFormSection';
import { ShimmerProfileAvatarFrame } from '@/components/profile/ShimmerProfileAvatarFrame';
import { Colors, Fonts, Radii, Shadows } from '@/constants/theme';
import { useAuth } from '@/context/AuthContext';
import { useHealthChat } from '@/context/HealthChatContext';
import { useSos } from '@/context/SosContext';
import { useUploads } from '@/context/UploadsContext';
import { pickPhotoFromGallery, takePhoto } from '@/services/mediaPicker';
import { placePhoneCall } from '@/services/sosService';
import { validateVitals } from '@/utils/vitalsValidation';
import { FamilyMember, UserProfile } from '@/types';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import {
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

type ProfileTab = 'profile' | 'family' | 'uploads';

export default function ProfileScreen() {
  const { user } = useAuth();
  const { tab } = useLocalSearchParams<{ tab?: string }>();
  const initialTab: ProfileTab =
    tab === 'uploads' ? 'uploads' : tab === 'family' ? 'family' : 'profile';
  return (
    <ProfileScreenContent
      key={`${user.email}_${initialTab}`}
      initialUser={user}
      initialTab={initialTab}
    />
  );
}

function ProfileScreenContent({
  initialUser,
  initialTab,
}: {
  initialUser: UserProfile;
  initialTab: ProfileTab;
}) {
  const insets = useSafeAreaInsets();
  const { user, updateProfile, signOut } = useAuth();
  const {
    members,
    addFamilyMember,
    updatePrimaryMemberVitals,
    updateFamilyMember,
    updateFamilyMemberPhoto,
    removeFamilyMember,
  } = useHealthChat();
  const { uploads } = useUploads();
  const { openSosSheet } = useSos();
  const { showToast } = useToast();

  const [activeTab, setActiveTab] = useState<ProfileTab>(initialTab);
  const [addModalVisible, setAddModalVisible] = useState(false);
  const [editingIndex, setEditingIndex] = useState<number | null>(null);

  const [name, setName] = useState(initialUser.name);
  const [email, setEmail] = useState(initialUser.email);
  const [phone, setPhone] = useState(initialUser.phone || '');
  const [photoUri, setPhotoUri] = useState<string | undefined>(initialUser.photo);
  const [age, setAge] = useState(initialUser.age || '');
  const [height, setHeight] = useState(initialUser.height || '');
  const [weight, setWeight] = useState(initialUser.weight || '');
  const [bloodGroup, setBloodGroup] = useState(initialUser.bloodGroup || '');
  const [existingDiseases, setExistingDiseases] = useState(
    initialUser.existingDiseases || ''
  );
  const [showVitalsErrors, setShowVitalsErrors] = useState(false);
  const [isSigningOut, setIsSigningOut] = useState(false);

  const handleSaveChanges = async () => {
    if (!name.trim()) {
      showToast('Name cannot be empty.');
      return;
    }
    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      showToast('Please enter a valid email address.');
      return;
    }

    const vitalsCheck = validateVitals({ age, height, weight });
    setShowVitalsErrors(true);
    if (vitalsCheck.hasError) {
      showToast(vitalsCheck.firstError);
      return;
    }

    const vitalsPayload = {
      age: age.trim(),
      height: height.trim(),
      weight: weight.trim(),
      bloodGroup: bloodGroup.trim(),
      existingDiseases: existingDiseases.trim() || 'None',
    };

    await updateProfile({
      name: name.trim(),
      email: email.trim(),
      phone: phone.trim(),
      photo: photoUri,
      ...vitalsPayload,
    });

    await updatePrimaryMemberVitals({
      n: name.trim().split(' ')[0] || 'Me',
      phone: phone.trim() || undefined,
      photo: photoUri,
      ...vitalsPayload,
    });

    showToast('Profile & health vitals saved successfully');
  };

  const handleEditMyPhoto = () => {
    Alert.alert('Edit Profile Picture', 'Update your profile photo', [
      {
        text: 'Choose from Gallery',
        onPress: async () => {
          try {
            const att = await pickPhotoFromGallery();
            if (att?.uri) {
              setPhotoUri(att.uri);
              await updateProfile({ photo: att.uri });
              await updateFamilyMemberPhoto(0, att.uri);
              showToast('Profile picture updated');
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
              await updateProfile({ photo: att.uri });
              await updateFamilyMemberPhoto(0, att.uri);
              showToast('Profile picture updated');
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
            onPress: async () => {
              setPhotoUri(undefined);
              await updateProfile({ photo: undefined });
              await updateFamilyMemberPhoto(0, undefined);
              showToast('Restored default profile picture');
            },
          },
        ]
        : []),
      { text: 'Cancel', style: 'cancel' },
    ]);
  };

  const openAddMemberSheet = () => {
    setEditingIndex(null);
    setAddModalVisible(true);
  };

  const openEditMemberSheet = (index: number) => {
    setEditingIndex(index);
    setAddModalVisible(true);
  };

  const handleSaveMemberSheet = async (payload: MemberFormPayload) => {
    if (editingIndex !== null) {
      await updateFamilyMember(editingIndex, {
        n: payload.name,
        r: payload.relation,
        phone: payload.phone || undefined,
        expoPushToken: payload.expoPushToken || undefined,
        age: payload.age,
        height: payload.height,
        weight: payload.weight,
        bloodGroup: payload.bloodGroup,
        existingDiseases: payload.existingDiseases,
        photo: payload.photo,
      });

      if (editingIndex === 0) {
        setPhone(payload.phone);
        setPhotoUri(payload.photo);
        setAge(payload.age);
        setHeight(payload.height);
        setWeight(payload.weight);
        setBloodGroup(payload.bloodGroup);
        setExistingDiseases(payload.existingDiseases);
        await updateProfile({
          phone: payload.phone,
          photo: payload.photo,
          age: payload.age,
          height: payload.height,
          weight: payload.weight,
          bloodGroup: payload.bloodGroup,
          existingDiseases: payload.existingDiseases,
        });
      }
      return;
    }

    await addFamilyMember(payload.name, payload.relation, {
      phone: payload.phone,
      expoPushToken: payload.expoPushToken,
      age: payload.age,
      height: payload.height,
      weight: payload.weight,
      bloodGroup: payload.bloodGroup,
      existingDiseases: payload.existingDiseases,
      photo: payload.photo,
    });
  };

  const handleEditMemberPhoto = (
    index: number,
    memberName: string,
    hasCustomPhoto: boolean
  ) => {
    Alert.alert(
      'Edit Profile Photo',
      `Update profile picture for ${memberName}`,
      [
        {
          text: 'Choose from Gallery',
          onPress: async () => {
            try {
              const att = await pickPhotoFromGallery();
              if (att?.uri) {
                await updateFamilyMemberPhoto(index, att.uri);
                if (index === 0) {
                  setPhotoUri(att.uri);
                  await updateProfile({ photo: att.uri });
                }
                showToast(`Updated photo for ${memberName}`);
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
                await updateFamilyMemberPhoto(index, att.uri);
                if (index === 0) {
                  setPhotoUri(att.uri);
                  await updateProfile({ photo: att.uri });
                }
                showToast(`Updated photo for ${memberName}`);
              } else {
                showToast('Camera capture cancelled');
              }
            } catch {
              showToast('Could not open camera');
            }
          },
        },
        ...(hasCustomPhoto
          ? [
            {
              text: 'Reset to Default',
              style: 'destructive' as const,
              onPress: async () => {
                await updateFamilyMemberPhoto(index, undefined);
                if (index === 0) {
                  setPhotoUri(undefined);
                  await updateProfile({ photo: undefined });
                }
                showToast(`Restored default photo for ${memberName}`);
              },
            },
          ]
          : []),
        { text: 'Cancel', style: 'cancel' },
      ]
    );
  };

  const handleRemoveMember = (index: number, memberName: string) => {
    Alert.alert(
      'Remove Family Member',
      `Are you sure you want to remove ${memberName}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Remove',
          style: 'destructive',
          onPress: async () => {
            await removeFamilyMember(index);
            showToast('Member removed from family vault');
          },
        },
      ]
    );
  };

  /* Preferences temporarily disabled
  const handleToggleReminders = async () => {
    const next = await toggleReminders();
    showToast(next ? 'Daily health reminders enabled' : 'Health reminders muted');
  };
  */

  const handleSignOut = async () => {
    if (isSigningOut) return;
    setIsSigningOut(true);
    try {
      await signOut();
      showToast('Signed out of Medi Family');
    } finally {
      setIsSigningOut(false);
    }
  };

  return (
    <View style={[styles.screen, { paddingTop: insets.top }]}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => router.back()}
          accessibilityRole="button"
          accessibilityLabel="Back to chat">
          <BackIcon size={20} color="#ffffff" />
        </TouchableOpacity>
        <View style={styles.headerTitles}>
          <Text style={styles.headerTitle}>
            {activeTab === 'profile'
              ? 'My Profile'
              : activeTab === 'family'
                ? 'Family Members'
                : 'Uploads'}
          </Text>
          {activeTab !== 'profile' && (
            <Text style={styles.headerSubtitle}>
              {activeTab === 'family'
                ? `${members.length} profiles stored in your family vault`
                : `${uploads.length} files saved permanently on this device`}
            </Text>
          )}
        </View>
      </View>

      {/* Top Segmented Switcher */}
      <View style={styles.tabBarWrapper}>
        <View style={styles.tabBar}>
          <TouchableOpacity
            style={[
              styles.tabButton,
              activeTab === 'profile' && styles.tabButtonActive,
            ]}
            onPress={() => setActiveTab('profile')}
            activeOpacity={0.8}
            accessibilityRole="tab"
            accessibilityLabel="My Profile"
            accessibilityState={{ selected: activeTab === 'profile' }}>
            <UserIcon
              size={13}
              color={activeTab === 'profile' ? '#ffffff' : Colors.ink600}
            />
            <Text
              style={[
                styles.tabButtonText,
                activeTab === 'profile' && styles.tabButtonTextActive,
              ]}
              numberOfLines={1}>
              Profile
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.tabButton,
              activeTab === 'family' && styles.tabButtonActive,
            ]}
            onPress={() => setActiveTab('family')}
            activeOpacity={0.8}
            accessibilityRole="tab"
            accessibilityLabel="Family Members"
            accessibilityState={{ selected: activeTab === 'family' }}>
            <UsersIcon
              size={13}
              color={activeTab === 'family' ? '#ffffff' : Colors.ink600}
            />
            <Text
              style={[
                styles.tabButtonText,
                activeTab === 'family' && styles.tabButtonTextActive,
              ]}
              numberOfLines={1}>
              Family ({members.length})
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.tabButton,
              activeTab === 'uploads' && styles.tabButtonActive,
            ]}
            onPress={() => setActiveTab('uploads')}
            activeOpacity={0.8}
            accessibilityRole="tab"
            accessibilityLabel="Saved Uploads"
            accessibilityState={{ selected: activeTab === 'uploads' }}>
            <ReportsIcon
              size={13}
              color={activeTab === 'uploads' ? '#ffffff' : Colors.ink600}
            />
            <Text
              style={[
                styles.tabButtonText,
                activeTab === 'uploads' && styles.tabButtonTextActive,
              ]}
              numberOfLines={1}>
              Uploads ({uploads.length})
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      {activeTab === 'uploads' ? (
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={[
            styles.scrollContent,
            { paddingBottom: Math.max(insets.bottom, 28) },
          ]}>
          <UploadsTabSection />
        </ScrollView>
      ) : activeTab === 'profile' ? (
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={[
            styles.scrollContent,
            { paddingBottom: Math.max(insets.bottom, 28) },
          ]}
          keyboardShouldPersistTaps="handled">
          {/* Profile Identity Card with Circular Shimmer Avatar Frame */}
          <View style={styles.profileCard}>
            <TouchableOpacity
              style={styles.avatarTouchable}
              onPress={handleEditMyPhoto}
              activeOpacity={0.85}
              accessibilityRole="button"
              accessibilityLabel="Edit profile picture">
              <ShimmerProfileAvatarFrame size={64}>
                <Avatar
                  relation="You"
                  name={name || user.name}
                  photoUrl={photoUri}
                  size={64}
                  radius={32}
                />
              </ShimmerProfileAvatarFrame>
              <View style={styles.myAvatarCameraBadge}>
                <CameraIcon size={11} color={Colors.terracotta} />
              </View>
            </TouchableOpacity>

            <View style={styles.profileMeta}>
              <Text style={styles.profileNameText} numberOfLines={1}>
                {name || user.name}
              </Text>
              <Text style={styles.profileEmailText} numberOfLines={1}>
                {email || user.email}
              </Text>

              <TouchableOpacity
                style={styles.editMyPhotoPill}
                onPress={handleEditMyPhoto}
                activeOpacity={0.8}>
                <CameraIcon size={11} color="#ffffff" />
                <Text style={styles.editMyPhotoPillText}>Edit Photo</Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* Card 1: Account Details */}
          <View style={styles.formCard}>
            <View style={styles.cardHeader}>
              <View style={styles.headerIconBadge}>
                <UserIcon size={17} color={Colors.terracotta} />
              </View>
              <View style={styles.headerTextWrap}>
                <Text style={styles.cardTitle}>Account Details</Text>
              </View>
            </View>

            <View style={styles.fieldGroup}>
              <Text style={styles.fieldLabel}>Full Name</Text>
              <TextInput
                style={styles.inputBox}
                value={name}
                onChangeText={setName}
                placeholder="Your name"
                placeholderTextColor={Colors.ink400}
              />
            </View>

            <View style={styles.fieldGroup}>
              <Text style={styles.fieldLabel}>Email Address</Text>
              <TextInput
                style={styles.inputBox}
                value={email}
                onChangeText={setEmail}
                keyboardType="email-address"
                placeholder="name@example.com"
                placeholderTextColor={Colors.ink400}
                autoCapitalize="none"
              />
            </View>

            <View style={[styles.fieldGroup, { marginBottom: 0 }]}>
              <Text style={styles.fieldLabel}>Emergency Phone Number</Text>
              <TextInput
                style={styles.inputBox}
                value={phone}
                onChangeText={setPhone}
                keyboardType="phone-pad"
                placeholder="+91 98765 43210"
                placeholderTextColor={Colors.ink400}
              />
            </View>
          </View>

          {/* Card 2: Structured Health Vitals & Checklist */}
          <VitalsFormSection
            title="My Health Vitals & Medical History"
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
            showValidationErrors={showVitalsErrors}
          />

          {/* Primary Save CTA */}
          <TouchableOpacity
            style={styles.saveButton}
            onPress={handleSaveChanges}
            activeOpacity={0.85}>
            <Text style={styles.saveButtonText}>Save Profile & Vitals</Text>
          </TouchableOpacity>

          {/* Preferences temporarily hidden for future release
          <Text style={styles.sectionHeading}>Preferences</Text>
          <View style={styles.preferenceCard}>
            <View style={styles.preferenceRow}>
              <View style={styles.preferenceTextWrap}>
                <Text style={styles.preferenceTitle}>Daily Health Reminders</Text>
                <Text style={styles.preferenceSub}>
                  Gentle hydration, vitals check and medication prompts
                </Text>
              </View>
              <Switch
                value={user.remindersEnabled}
                onValueChange={handleToggleReminders}
                trackColor={{ false: Colors.ink200, true: Colors.terracotta }}
                thumbColor="#ffffff"
              />
            </View>
          </View>
          */}

          {/* Two-Way Family SOS Quick Entry */}
          <TouchableOpacity
            style={styles.sosCenterCard}
            onPress={() => openSosSheet()}
            activeOpacity={0.85}>
            <View style={styles.sosCenterIcon}>
              <SosShieldIcon size={18} color="#ffffff" />
            </View>
            <View style={styles.preferenceTextWrap}>
              <Text style={styles.sosCenterTitle}>
                Family Emergency SOS
              </Text>
              <Text style={styles.preferenceSub}>
                Send emergency alerts and call your family contacts
              </Text>
            </View>
            <Text style={styles.sosCenterAction}>Open</Text>
          </TouchableOpacity>

          {/* Sign Out Button */}
          <TouchableOpacity
            style={[styles.signOutButton, isSigningOut && { opacity: 0.65 }]}
            onPress={handleSignOut}
            disabled={isSigningOut}
            activeOpacity={0.8}>
            <Text style={styles.signOutButtonText}>
              {isSigningOut ? 'Signing out...' : 'Sign Out of Medi Family'}
            </Text>
          </TouchableOpacity>
        </ScrollView>
      ) : (
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={[
            styles.scrollContent,
            { paddingBottom: Math.max(insets.bottom, 28) },
          ]}>
          {/* Compact Family Vault Header Banner */}
          <View style={styles.familyVaultBar}>
            <View style={styles.vaultLeft}>
              <View style={styles.headerIconBadge}>
                <UsersIcon size={18} color={Colors.terracotta} />
              </View>
              <View style={styles.vaultTextWrap}>
                <Text style={styles.vaultTitle} numberOfLines={1}>
                  Family Health Vault
                </Text>
              </View>
            </View>

            <TouchableOpacity
              style={styles.vaultAddButton}
              onPress={openAddMemberSheet}
              activeOpacity={0.85}>
              <PlusIcon size={14} color="#ffffff" />
              <Text style={styles.vaultAddButtonText}>Add Member</Text>
            </TouchableOpacity>
          </View>

          {/* Family Members List */}
          {members.map((member, index) => {
            const effectiveAge = index === 0 ? age || member.age : member.age;
            const effectiveBlood =
              index === 0 ? bloodGroup || member.bloodGroup : member.bloodGroup;
            const effectiveHeight =
              index === 0 ? height || member.height : member.height;
            const effectiveWeight =
              index === 0 ? weight || member.weight : member.weight;
            const effectiveDiseases =
              index === 0
                ? existingDiseases || member.existingDiseases
                : member.existingDiseases;
            const effectivePhoto =
              index === 0 ? photoUri ?? member.photo : member.photo;

            return (
              <View key={`${member.n}_${index}`} style={styles.familyMemberCard}>
                {/* Member Header Row */}
                <View style={styles.memberTopRow}>
                  <TouchableOpacity
                    style={styles.avatarTouchable}
                    onPress={() =>
                      handleEditMemberPhoto(
                        index,
                        member.n,
                        Boolean(effectivePhoto)
                      )
                    }
                    activeOpacity={0.8}
                    accessibilityRole="button"
                    accessibilityLabel={`Edit profile photo for ${member.n}`}>
                    <Avatar
                      relation={member.r}
                      name={member.n}
                      photoUrl={effectivePhoto}
                      size={54}
                      radius={18}
                    />
                    <View style={styles.avatarCameraBadge}>
                      <CameraIcon size={10} color="#ffffff" />
                    </View>
                  </TouchableOpacity>

                  <View style={styles.memberInfo}>
                    <View style={styles.memberNameRow}>
                      <Text style={styles.memberName} numberOfLines={1}>
                        {member.n}
                      </Text>
                      {index === 0 && (
                        <View style={styles.primaryTag}>
                          <Text style={styles.primaryTagText}>Primary</Text>
                        </View>
                      )}
                    </View>
                    <Text style={styles.memberRelation}>{member.r}</Text>

                    <View style={styles.memberPhotoActions}>
                      <TouchableOpacity
                        style={styles.editPhotoButton}
                        onPress={() => openEditMemberSheet(index)}
                        activeOpacity={0.75}>
                        <EditIcon size={11} color={Colors.terracotta} />
                        <Text style={styles.editPhotoText}>Edit Details</Text>
                      </TouchableOpacity>

                      <TouchableOpacity
                        style={styles.editPhotoButton}
                        onPress={() =>
                          handleEditMemberPhoto(
                            index,
                            member.n,
                            Boolean(effectivePhoto)
                          )
                        }
                        activeOpacity={0.75}>
                        <CameraIcon size={11} color={Colors.terracotta} />
                        <Text style={styles.editPhotoText}>Photo</Text>
                      </TouchableOpacity>

                      {index !== 0 && (
                        <TouchableOpacity
                          style={styles.removeButton}
                          onPress={() => handleRemoveMember(index, member.n)}
                          activeOpacity={0.75}>
                          <Text style={styles.removeButtonText}>Remove</Text>
                        </TouchableOpacity>
                      )}
                    </View>
                  </View>
                </View>

                {/* Unified 4-Metric Horizontal Vitals Strip */}
                <View style={styles.vitalsStrip}>
                  <View style={styles.vitalsStripCell}>
                    <Text style={styles.stripLabel}>Age</Text>
                    <Text style={styles.stripValue}>
                      {effectiveAge ? `${effectiveAge} yrs` : '—'}
                    </Text>
                  </View>
                  <View style={styles.stripDivider} />
                  <View style={styles.vitalsStripCell}>
                    <Text style={styles.stripLabel}>Blood</Text>
                    <Text
                      style={[
                        styles.stripValue,
                        Boolean(effectiveBlood) && { color: Colors.terracotta },
                      ]}>
                      {effectiveBlood || '—'}
                    </Text>
                  </View>
                  <View style={styles.stripDivider} />
                  <View style={styles.vitalsStripCell}>
                    <Text style={styles.stripLabel}>Height</Text>
                    <Text style={styles.stripValue}>
                      {effectiveHeight || '—'}
                    </Text>
                  </View>
                  <View style={styles.stripDivider} />
                  <View style={styles.vitalsStripCell}>
                    <Text style={styles.stripLabel}>Weight</Text>
                    <Text style={styles.stripValue}>
                      {effectiveWeight || '—'}
                    </Text>
                  </View>
                </View>

                {/* Existing Diseases Field (consistent across all members) */}
                <View style={styles.memberConditionsBox}>
                  <Text style={styles.memberConditionsLabel}>
                    Existing Diseases:{' '}
                  </Text>
                  <Text style={styles.memberConditionsValue} numberOfLines={2}>
                    {effectiveDiseases || 'None'}
                  </Text>
                </View>

                {/* Emergency Phone & Two-Way SOS Actions */}
                <View style={styles.memberSosBar}>
                  <View style={styles.memberPhoneRow}>
                    <PhoneIcon size={13} color={Colors.ink600} />
                    <Text style={styles.memberPhoneText} numberOfLines={1}>
                      {index === 0
                        ? phone || member.phone || 'Add your emergency phone'
                        : member.phone || 'No emergency phone added'}
                    </Text>
                  </View>

                  {index !== 0 && (
                    <View style={styles.memberSosButtons}>
                      <TouchableOpacity
                        style={styles.memberCallBtn}
                        onPress={() => {
                          if (member.phone) {
                            placePhoneCall(member.phone);
                          } else {
                            openEditMemberSheet(index);
                            showToast(`Add a phone number for ${member.n}`);
                          }
                        }}
                        activeOpacity={0.8}>
                        <PhoneIcon size={11} color={Colors.terracotta} />
                        <Text style={styles.memberCallBtnText}>
                          {member.phone ? 'Call' : 'Add Phone'}
                        </Text>
                      </TouchableOpacity>

                      <TouchableOpacity
                        style={styles.memberSosBtn}
                        onPress={() => openSosSheet(index)}
                        activeOpacity={0.85}>
                        <SosShieldIcon size={11} color="#ffffff" />
                        <Text style={styles.memberSosBtnText}>SOS</Text>
                      </TouchableOpacity>
                    </View>
                  )}
                </View>
              </View>
            );
          })}

          {/* Bottom Add Family Member CTA */}
          {members.length <= 1 && (
            <View style={styles.emptyFamilyCard}>
              <View style={styles.emptyFamilyIcon}>
                <UsersIcon size={20} color={Colors.terracotta} />
              </View>
              <Text style={styles.emptyFamilyTitle}>No family members added yet</Text>
              <Text style={styles.emptyFamilySub}>
                Add parents, spouse, or children to manage their vitals and two-way emergency SOS alerts.
              </Text>
            </View>
          )}

          <TouchableOpacity
            style={styles.bottomAddButton}
            onPress={openAddMemberSheet}
            activeOpacity={0.8}>
            <PlusIcon size={16} color={Colors.terracotta} />
            <Text style={styles.bottomAddButtonText}>
              {members.length <= 1 ? 'Add Your First Family Member' : 'Add Another Family Member'}
            </Text>
          </TouchableOpacity>
        </ScrollView>
      )}

      {/* Bottom Sheet for Adding / Editing Family Members */}
      <AddMemberModal
        visible={addModalVisible}
        editingIndex={editingIndex}
        editingMember={
          editingIndex !== null && members[editingIndex]
            ? (() => {
              const target = members[editingIndex];
              if (editingIndex === 0) {
                const synced: FamilyMember = {
                  ...target,
                  phone: phone || target.phone,
                  age: age || target.age,
                  height: height || target.height,
                  weight: weight || target.weight,
                  bloodGroup: bloodGroup || target.bloodGroup,
                  existingDiseases:
                    existingDiseases || target.existingDiseases,
                  photo: photoUri ?? target.photo,
                };
                return synced;
              }
              return target;
            })()
            : null
        }
        onClose={() => {
          setAddModalVisible(false);
          setEditingIndex(null);
        }}
        onSaveMember={handleSaveMemberSheet}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#f7f3ed',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: Colors.terracotta,
    paddingHorizontal: 16,
    paddingVertical: 14,
    ...Shadows.card,
  },
  backButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255, 255, 255, 0.16)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitles: {
    flex: 1,
  },
  headerTitle: {
    fontFamily: Fonts.serifBold,
    fontSize: 18,
    color: '#ffffff',
  },
  headerSubtitle: {
    fontFamily: Fonts.sans,
    fontSize: 12,
    color: '#fed7aa',
  },
  tabBarWrapper: {
    backgroundColor: Colors.paper,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderLight,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  tabBar: {
    flexDirection: 'row',
    backgroundColor: Colors.sand100,
    borderRadius: Radii.md,
    padding: 4,
    gap: 4,
  },
  tabButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingVertical: 9,
    paddingHorizontal: 8,
    borderRadius: 10,
  },
  tabButtonActive: {
    backgroundColor: Colors.terracotta,
    ...Shadows.subtle,
  },
  tabButtonText: {
    fontFamily: Fonts.sansSemiBold,
    fontSize: 11.5,
    color: Colors.ink600,
  },
  tabButtonTextActive: {
    fontFamily: Fonts.sansBold,
    color: '#ffffff',
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    padding: 14,
  },
  profileCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    backgroundColor: Colors.terracotta,
    borderRadius: Radii.xl,
    padding: 18,
    marginBottom: 12,
    ...Shadows.card,
  },
  myAvatarCameraBadge: {
    position: 'absolute',
    bottom: -2,
    right: -2,
    zIndex: 5,
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: '#ffffff',
    borderWidth: 2,
    borderColor: Colors.terracotta,
    alignItems: 'center',
    justifyContent: 'center',
  },
  profileMeta: {
    flex: 1,
  },
  profileNameText: {
    fontFamily: Fonts.sansBold,
    fontSize: 18,
    color: '#ffffff',
    marginBottom: 2,
  },
  profileEmailText: {
    fontFamily: Fonts.sans,
    fontSize: 13,
    color: '#fed7aa',
  },
  editMyPhotoPill: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 5,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    borderRadius: Radii.full,
    paddingHorizontal: 10,
    paddingVertical: 4,
    marginTop: 8,
  },
  editMyPhotoPillText: {
    fontFamily: Fonts.sansSemiBold,
    fontSize: 11.5,
    color: '#ffffff',
  },
  sectionHeading: {
    fontFamily: Fonts.sansBold,
    fontSize: 12.5,
    color: Colors.ink500,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
    marginBottom: 8,
    marginLeft: 4,
  },
  formCard: {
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
  fieldGroup: {
    marginBottom: 12,
  },
  fieldLabel: {
    fontFamily: Fonts.sansSemiBold,
    fontSize: 12,
    color: Colors.ink800,
    marginBottom: 5,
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
  saveButton: {
    backgroundColor: Colors.terracotta,
    borderRadius: Radii.md,
    paddingVertical: 14,
    alignItems: 'center',
    marginBottom: 22,
    ...Shadows.card,
  },
  saveButtonText: {
    fontFamily: Fonts.sansBold,
    fontSize: 15,
    color: '#ffffff',
  },
  preferenceCard: {
    backgroundColor: Colors.paper,
    borderWidth: 1,
    borderColor: Colors.borderLight,
    borderRadius: Radii.lg,
    padding: 16,
    marginBottom: 20,
    ...Shadows.subtle,
  },
  preferenceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  preferenceTextWrap: {
    flex: 1,
  },
  preferenceTitle: {
    fontFamily: Fonts.sansSemiBold,
    fontSize: 13.5,
    color: Colors.ink900,
  },
  preferenceSub: {
    fontFamily: Fonts.sans,
    fontSize: 11.5,
    color: Colors.ink500,
    marginTop: 2,
  },
  signOutButton: {
    borderWidth: 1.5,
    borderColor: Colors.alertBorder,
    backgroundColor: Colors.alertSoft,
    borderRadius: Radii.md,
    paddingVertical: 14,
    alignItems: 'center',
    marginBottom: 12,
  },
  signOutButtonText: {
    fontFamily: Fonts.sansBold,
    fontSize: 14.5,
    color: Colors.alert,
  },
  // Redesigned Family Members Tab Styles
  familyVaultBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    backgroundColor: Colors.paper,
    borderWidth: 1,
    borderColor: Colors.borderLight,
    borderRadius: Radii.lg,
    padding: 12,
    marginBottom: 14,
    ...Shadows.subtle,
  },
  vaultLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  vaultTextWrap: {
    flex: 1,
  },
  vaultTitle: {
    fontFamily: Fonts.sansBold,
    fontSize: 14.5,
    color: Colors.ink900,
  },
  vaultSubtitle: {
    fontFamily: Fonts.sans,
    fontSize: 11,
    color: Colors.ink500,
    marginTop: 1,
  },
  vaultAddButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: Colors.terracotta,
    borderRadius: Radii.full,
    paddingHorizontal: 12,
    paddingVertical: 8,
    ...Shadows.subtle,
  },
  vaultAddButtonText: {
    fontFamily: Fonts.sansBold,
    fontSize: 11.5,
    color: '#ffffff',
  },
  familyMemberCard: {
    backgroundColor: Colors.paper,
    borderWidth: 1,
    borderColor: Colors.borderLight,
    borderRadius: Radii.lg,
    padding: 14,
    marginBottom: 12,
    ...Shadows.subtle,
  },
  memberTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 12,
  },
  avatarTouchable: {
    position: 'relative',
  },
  avatarCameraBadge: {
    position: 'absolute',
    bottom: -2,
    right: -2,
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: Colors.terracotta,
    borderWidth: 2,
    borderColor: '#ffffff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  memberInfo: {
    flex: 1,
  },
  memberNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  memberName: {
    fontFamily: Fonts.sansBold,
    fontSize: 15.5,
    color: Colors.ink900,
    flexShrink: 1,
  },
  memberRelation: {
    fontFamily: Fonts.sans,
    fontSize: 12,
    color: Colors.ink500,
    marginTop: 1,
  },
  primaryTag: {
    backgroundColor: Colors.terracottaSoft,
    paddingHorizontal: 8,
    paddingVertical: 2.5,
    borderRadius: Radii.full,
    borderWidth: 1,
    borderColor: '#fed7aa',
  },
  primaryTagText: {
    fontFamily: Fonts.sansBold,
    fontSize: 10,
    color: Colors.terracotta,
  },
  memberPhotoActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 6,
    marginTop: 6,
  },
  editPhotoButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: Colors.sand50,
    borderWidth: 1,
    borderColor: Colors.borderSubtle,
    borderRadius: Radii.full,
    paddingHorizontal: 9,
    paddingVertical: 4,
  },
  editPhotoText: {
    fontFamily: Fonts.sansSemiBold,
    fontSize: 11,
    color: Colors.terracotta,
  },
  removeButton: {
    backgroundColor: Colors.alertSoft,
    borderWidth: 1,
    borderColor: Colors.alertBorder,
    borderRadius: Radii.full,
    paddingHorizontal: 9,
    paddingVertical: 4,
  },
  removeButtonText: {
    fontFamily: Fonts.sansSemiBold,
    fontSize: 11,
    color: Colors.alert,
  },
  vitalsStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.sand50,
    borderWidth: 1,
    borderColor: Colors.borderSubtle,
    borderRadius: Radii.md,
    paddingVertical: 9,
    marginBottom: 10,
  },
  vitalsStripCell: {
    flex: 1,
    alignItems: 'center',
    paddingHorizontal: 4,
  },
  stripDivider: {
    width: 1,
    height: 24,
    backgroundColor: Colors.borderLight,
  },
  stripLabel: {
    fontFamily: Fonts.sansSemiBold,
    fontSize: 10,
    color: Colors.ink500,
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  stripValue: {
    fontFamily: Fonts.sansBold,
    fontSize: 12.5,
    color: Colors.ink900,
    marginTop: 2,
  },
  memberConditionsBox: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    backgroundColor: Colors.terracottaSoft,
    borderColor: '#fed7aa',
    borderRadius: Radii.md,
    borderWidth: 1,
    paddingHorizontal: 11,
    paddingVertical: 8,
  },
  memberConditionsLabel: {
    fontFamily: Fonts.sansSemiBold,
    fontSize: 11.5,
    color: Colors.terracottaDark,
  },
  memberConditionsValue: {
    fontFamily: Fonts.sansBold,
    fontSize: 12,
    color: Colors.terracotta,
    flexShrink: 1,
  },
  sosCenterCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: Colors.terracottaSoft,
    borderWidth: 1.5,
    borderColor: '#fed7aa',
    borderRadius: Radii.lg,
    padding: 14,
    marginTop: 12,
    marginBottom: 16,
  },
  sosCenterIcon: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: Colors.terracotta,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sosCenterTitle: {
    fontFamily: Fonts.sansBold,
    fontSize: 13.5,
    color: Colors.terracottaDark,
  },
  sosCenterAction: {
    fontFamily: Fonts.sansBold,
    fontSize: 12.5,
    color: Colors.terracotta,
  },
  memberSosBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    marginTop: 8,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: Colors.borderLight,
  },
  memberPhoneRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flex: 1,
  },
  memberPhoneText: {
    fontFamily: Fonts.sansMedium,
    fontSize: 12,
    color: Colors.ink600,
    flexShrink: 1,
  },
  memberSosButtons: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  memberCallBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    height: 28,
    backgroundColor: Colors.terracottaSoft,
    borderWidth: 1,
    borderColor: '#fed7aa',
    borderRadius: Radii.full,
    paddingHorizontal: 10,
  },
  memberCallBtnText: {
    fontFamily: Fonts.sansBold,
    fontSize: 11,
    color: Colors.terracotta,
  },
  memberSosBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    height: 28,
    backgroundColor: Colors.terracotta,
    borderRadius: Radii.full,
    paddingHorizontal: 11,
  },
  memberSosBtnText: {
    fontFamily: Fonts.sansBold,
    fontSize: 11,
    color: '#ffffff',
  },
  emptyFamilyCard: {
    backgroundColor: Colors.paper,
    borderWidth: 1,
    borderColor: Colors.borderLight,
    borderRadius: Radii.lg,
    padding: 18,
    alignItems: 'center',
    marginBottom: 12,
    ...Shadows.subtle,
  },
  emptyFamilyIcon: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: Colors.terracottaSoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  emptyFamilyTitle: {
    fontFamily: Fonts.sansBold,
    fontSize: 14.5,
    color: Colors.ink900,
    marginBottom: 4,
  },
  emptyFamilySub: {
    fontFamily: Fonts.sans,
    fontSize: 12.5,
    color: Colors.ink500,
    textAlign: 'center',
    lineHeight: 18,
  },
  bottomAddButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: Colors.paper,
    borderWidth: 1.5,
    borderColor: Colors.terracotta,
    borderStyle: 'dashed',
    borderRadius: Radii.lg,
    paddingVertical: 14,
    marginTop: 4,
    marginBottom: 12,
  },
  bottomAddButtonText: {
    fontFamily: Fonts.sansBold,
    fontSize: 13.5,
    color: Colors.terracotta,
  },
});
