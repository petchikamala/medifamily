import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BackIcon, LockIcon } from '@/components/common/SvgIcons';
import { Colors, Fonts, Radii, Shadows } from '@/constants/theme';
import { useToast } from '@/components/common/Toast';
import { useAuth } from '@/context/AuthContext';

export default function ResetPasswordScreen() {
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ sentEmail?: string }>();
  const { updatePassword, cancelPasswordRecovery } = useAuth();
  const { showToast } = useToast();

  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const calculateStrength = (p: string): number => {
    let s = 0;
    if (p.length >= 8) s++;
    if (/[a-z]/i.test(p) && /\d/.test(p)) s++;
    if (p.length >= 12 || /[^a-z0-9]/i.test(p)) s++;
    return s;
  };

  const strength = calculateStrength(newPassword);

  const handleReset = async () => {
    if (isSubmitting) return;
    if (newPassword.length < 8) {
      setErrorMsg('Use at least 8 characters with letters and numbers.');
      return;
    }
    if (!confirmPassword) {
      setErrorMsg('Please re-enter your new password.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setErrorMsg('Passwords do not match. Please verify both fields.');
      return;
    }

    setErrorMsg('');
    setIsSubmitting(true);
    const { error } = await updatePassword(newPassword);
    setIsSubmitting(false);

    if (error) {
      setErrorMsg(error);
      showToast(error);
      return;
    }

    showToast('Password updated! Please sign in with your new password.');
    router.replace('/(auth)/signin' as any);
  };

  const handleCancelToSignIn = async () => {
    await cancelPasswordRecovery();
    router.replace('/(auth)/signin' as any);
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={styles.keyboardView}>
      <ScrollView
        contentContainerStyle={[
          styles.scrollContainer,
          { paddingTop: insets.top + 16, paddingBottom: Math.max(insets.bottom, 24) },
        ]}
        keyboardShouldPersistTaps="handled">
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity
            style={styles.backButton}
            onPress={handleCancelToSignIn}
            accessibilityRole="button"
            accessibilityLabel="Back">
            <BackIcon size={20} color="#ffffff" />
          </TouchableOpacity>

          <View style={styles.iconCircle}>
            <LockIcon size={32} color={Colors.emerald} />
          </View>

          <Text style={styles.title}>Set a new password</Text>
          <Text style={styles.subtitle}>
            {params.sentEmail
              ? `Reset link verified for ${params.sentEmail}. Choose a password you haven’t used before.`
              : 'Choose a strong password you haven’t used before.'}
          </Text>
        </View>

        {/* Form */}
        <View style={styles.sheet}>
          {Boolean(errorMsg) && (
            <View style={styles.errorBanner}>
              <Text style={styles.errorBannerText}>{errorMsg}</Text>
            </View>
          )}

          {/* New Password */}
          <View style={styles.fieldGroup}>
            <Text style={styles.fieldLabel}>New password</Text>
            <View style={styles.inputBox}>
              <LockIcon size={18} color={Colors.ink400} />
              <TextInput
                style={styles.textInput}
                placeholder="Enter new password"
                placeholderTextColor={Colors.ink400}
                secureTextEntry={!showNew}
                autoCapitalize="none"
                value={newPassword}
                onChangeText={t => {
                  setNewPassword(t);
                  if (errorMsg) setErrorMsg('');
                }}
              />
              <TouchableOpacity
                onPress={() => setShowNew(!showNew)}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                <Text style={styles.toggleText}>{showNew ? 'Hide' : 'Show'}</Text>
              </TouchableOpacity>
            </View>

            {newPassword.length > 0 && (
              <View style={styles.meterRow}>
                <View
                  style={[
                    styles.meterBar,
                    strength >= 1 && { backgroundColor: Colors.alert },
                  ]}
                />
                <View
                  style={[
                    styles.meterBar,
                    strength >= 2 && { backgroundColor: Colors.honey },
                  ]}
                />
                <View
                  style={[
                    styles.meterBar,
                    strength >= 3 && { backgroundColor: Colors.emerald },
                  ]}
                />
              </View>
            )}
            <Text style={styles.hintText}>Use 8 or more characters with letters and numbers.</Text>
          </View>

          {/* Confirm Password */}
          <View style={styles.fieldGroup}>
            <Text style={styles.fieldLabel}>Confirm password</Text>
            <View style={styles.inputBox}>
              <LockIcon size={18} color={Colors.ink400} />
              <TextInput
                style={styles.textInput}
                placeholder="Re-enter new password"
                placeholderTextColor={Colors.ink400}
                secureTextEntry={!showConfirm}
                autoCapitalize="none"
                value={confirmPassword}
                onChangeText={t => {
                  setConfirmPassword(t);
                  if (errorMsg) setErrorMsg('');
                }}
              />
              <TouchableOpacity
                onPress={() => setShowConfirm(!showConfirm)}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                <Text style={styles.toggleText}>{showConfirm ? 'Hide' : 'Show'}</Text>
              </TouchableOpacity>
            </View>
          </View>

          <TouchableOpacity
            style={[styles.primaryButton, isSubmitting && { opacity: 0.65 }]}
            onPress={handleReset}
            disabled={isSubmitting}
            activeOpacity={0.85}>
            <Text style={styles.primaryButtonText}>
              {isSubmitting ? 'Updating...' : 'Reset password'}
            </Text>
          </TouchableOpacity>

          <View style={styles.switchRow}>
            <Text style={styles.switchText}>Changed your mind? </Text>
            <TouchableOpacity onPress={handleCancelToSignIn}>
              <Text style={styles.switchLink}>Back to sign in</Text>
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  keyboardView: {
    flex: 1,
    backgroundColor: '#1c1917',
  },
  scrollContainer: {
    flexGrow: 1,
    justifyContent: 'flex-end',
  },
  header: {
    paddingHorizontal: 24,
    paddingBottom: 24,
  },
  backButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
  },
  iconCircle: {
    width: 64,
    height: 64,
    borderRadius: 24,
    backgroundColor: Colors.emeraldSoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
    borderWidth: 2,
    borderColor: '#a7f3d0',
  },
  title: {
    fontFamily: Fonts.serifBold,
    fontSize: 26,
    color: '#ffffff',
    marginBottom: 6,
  },
  subtitle: {
    fontFamily: Fonts.sans,
    fontSize: 14,
    color: '#fed7aa',
    lineHeight: 20,
  },
  sheet: {
    backgroundColor: Colors.paper,
    borderTopLeftRadius: Radii.xl,
    borderTopRightRadius: Radii.xl,
    paddingHorizontal: 22,
    paddingTop: 26,
    paddingBottom: 26,
    ...Shadows.modal,
  },
  errorBanner: {
    backgroundColor: Colors.alertSoft,
    borderWidth: 1,
    borderColor: Colors.alertBorder,
    borderRadius: Radii.md,
    padding: 10,
    marginBottom: 14,
  },
  errorBannerText: {
    fontFamily: Fonts.sansMedium,
    fontSize: 12.5,
    color: Colors.alert,
  },
  fieldGroup: {
    marginBottom: 14,
  },
  fieldLabel: {
    fontFamily: Fonts.sansSemiBold,
    fontSize: 13,
    color: Colors.ink800,
    marginBottom: 6,
  },
  inputBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: Colors.sand50,
    borderWidth: 1.5,
    borderColor: Colors.borderSubtle,
    borderRadius: Radii.md,
    paddingHorizontal: 14,
    height: 50,
  },
  textInput: {
    flex: 1,
    fontFamily: Fonts.sansMedium,
    fontSize: 14.5,
    color: Colors.ink900,
    paddingVertical: 0,
  },
  toggleText: {
    fontFamily: Fonts.sansBold,
    fontSize: 12.5,
    color: Colors.terracotta,
  },
  meterRow: {
    flexDirection: 'row',
    gap: 5,
    marginTop: 8,
  },
  meterBar: {
    flex: 1,
    height: 4,
    borderRadius: 2,
    backgroundColor: Colors.ink200,
  },
  hintText: {
    fontFamily: Fonts.sans,
    fontSize: 12,
    color: Colors.ink500,
    marginTop: 6,
  },
  primaryButton: {
    backgroundColor: Colors.terracotta,
    borderRadius: Radii.md,
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8,
    ...Shadows.subtle,
  },
  primaryButtonText: {
    fontFamily: Fonts.sansBold,
    fontSize: 15.5,
    color: '#ffffff',
  },
  switchRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 20,
  },
  switchText: {
    fontFamily: Fonts.sans,
    fontSize: 13.5,
    color: Colors.ink500,
  },
  switchLink: {
    fontFamily: Fonts.sansBold,
    fontSize: 13.5,
    color: Colors.terracotta,
  },
});
