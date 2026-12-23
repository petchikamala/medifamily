import { AuthHeader } from '@/components/auth/AuthHeader';
import { AuthStatusBanner } from '@/components/auth/AuthStatusBanner';
import { LockIcon } from '@/components/common/SvgIcons';
import { useToast } from '@/components/common/Toast';
import { Colors, Fonts, Radii, Shadows } from '@/constants/theme';
import { useAuth } from '@/context/AuthContext';
import { useAuthKeyboardScroll } from '@/hooks/useAuthKeyboardScroll';
import { validatePassword } from '@/utils/authValidation';
import * as Linking from 'expo-linking';
import { router, useLocalSearchParams } from 'expo-router';
import React, { useEffect, useRef, useState } from 'react';
import {
  Keyboard,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

type ResetField = 'newPassword' | 'confirmPassword';

export default function ResetPasswordScreen() {
  const insets = useSafeAreaInsets();
  const { height: windowHeight } = useWindowDimensions();
  const params = useLocalSearchParams<{
    sentEmail?: string;
    code?: string;
    token_hash?: string;
    access_token?: string;
    refresh_token?: string;
    type?: string;
    error?: string;
    error_description?: string;
  }>();
  const incomingUrl = Linking.useLinkingURL();
  const {
    user,
    recoveryLinkError,
    clearRecoveryLinkError,
    ensureRecoverySessionFromParams,
    updatePassword,
    cancelPasswordRecovery,
  } = useAuth();
  const { showToast } = useToast();

  const confirmPasswordInputRef = useRef<React.ElementRef<typeof TextInput>>(
    null
  );

  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isVerifyingLink, setIsVerifyingLink] = useState(true);
  const [hasRecoverySession, setHasRecoverySession] = useState(false);

  useEffect(() => {
    let active = true;
    const paramCode = typeof params.code === 'string' ? params.code : undefined;
    const paramTokenHash =
      typeof params.token_hash === 'string' ? params.token_hash : undefined;
    const paramAccess =
      typeof params.access_token === 'string' ? params.access_token : undefined;
    const paramRefresh =
      typeof params.refresh_token === 'string'
        ? params.refresh_token
        : undefined;
    const paramType = typeof params.type === 'string' ? params.type : undefined;
    const paramErr = typeof params.error === 'string' ? params.error : undefined;
    const paramErrDesc =
      typeof params.error_description === 'string'
        ? params.error_description
        : undefined;

    void (async () => {
      const res = await ensureRecoverySessionFromParams({
        url: incomingUrl,
        code: paramCode,
        token_hash: paramTokenHash,
        access_token: paramAccess,
        refresh_token: paramRefresh,
        type: paramType,
        error: paramErr,
        error_description: paramErrDesc,
      });
      if (!active) return;
      setHasRecoverySession(res.hasSession);
      if (res.error) {
        setErrorMsg(res.error);
      } else if (res.hasSession) {
        setErrorMsg('');
      }
      setIsVerifyingLink(false);
    })();

    return () => {
      active = false;
    };
  }, [
    ensureRecoverySessionFromParams,
    incomingUrl,
    params.access_token,
    params.code,
    params.error,
    params.error_description,
    params.refresh_token,
    params.token_hash,
    params.type,
  ]);

  const isSmallScreen = windowHeight < 700;
  const {
    scrollViewRef,
    isKeyboardOpen,
    sheetBottomPadding,
    handleRootLayout,
    handleSheetLayout,
    registerFieldLayout,
    handleFieldFocus,
  } = useAuthKeyboardScroll<ResetField>(
    {
      newPassword: { y: 0, height: 96 },
      confirmPassword: { y: 108, height: 78 },
    },
    {
      insetTop: insets.top,
      insetBottom: insets.bottom,
      windowHeight,
      compact: isSmallScreen,
    }
  );

  const calculateStrength = (p: string): number => {
    let s = 0;
    if (p.length >= 8) s++;
    if (/[a-z]/i.test(p) && /\d/.test(p)) s++;
    if (p.length >= 12 || /[^a-z0-9]/i.test(p)) s++;
    return s;
  };

  const strength = calculateStrength(newPassword);

  const verifiedEmail = (params.sentEmail || user.email || '').trim();

  const handleReset = async () => {
    if (isSubmitting || isVerifyingLink) return;
    const passwordErr = validatePassword(newPassword);
    if (passwordErr) {
      setErrorMsg(passwordErr);
      showToast(passwordErr);
      return;
    }
    if (!confirmPassword) {
      const msg = 'Please re-enter your new password.';
      setErrorMsg(msg);
      showToast(msg);
      return;
    }
    if (newPassword !== confirmPassword) {
      const msg = 'Passwords do not match. Please verify both fields.';
      setErrorMsg(msg);
      showToast(msg);
      return;
    }

    Keyboard.dismiss();
    clearRecoveryLinkError();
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
    router.replace({
      pathname: '/(auth)/signin',
      params: verifiedEmail
        ? { pendingEmail: verifiedEmail, passwordReset: '1' }
        : { passwordReset: '1' },
    } as any);
  };

  const handleCancelToSignIn = async () => {
    Keyboard.dismiss();
    await cancelPasswordRecovery();
    router.replace('/(auth)/signin' as any);
  };

  const handleRequestNewReset = async () => {
    Keyboard.dismiss();
    await cancelPasswordRecovery();
    router.replace('/(auth)/forgot' as any);
  };

  const heroSubtitle = verifiedEmail
    ? `Reset link verified for ${verifiedEmail}. Choose a password you haven’t used before.`
    : 'Choose a strong password you haven’t used before.';

  return (
    <View style={styles.screen} onLayout={handleRootLayout}>
      <ScrollView
        ref={scrollViewRef}
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        bounces={false}>
        {/* Hero Header with MediFamily Terracotta Illustration */}
        <View style={styles.heroWrap}>
          <AuthHeader
            title="Set a new password"
            subtitle={heroSubtitle}
            compact={isSmallScreen || isKeyboardOpen}
            fillAvailable
            onBack={handleCancelToSignIn}
          />
        </View>

        {/* Form Bottom Sheet */}
        <View
          onLayout={handleSheetLayout}
          style={[
            styles.sheet,
            isSmallScreen && styles.sheetCompact,
            { paddingBottom: sheetBottomPadding },
          ]}>
          <View style={styles.sheetInner}>
            {/* New Password */}
            <View
              onLayout={registerFieldLayout('newPassword')}
              style={[
                styles.fieldGroup,
                isSmallScreen && styles.fieldGroupCompact,
              ]}>
              <Text style={styles.fieldLabel}>New password</Text>
              <View
                style={[
                  styles.inputBox,
                  isSmallScreen && styles.inputBoxCompact,
                ]}>
                <LockIcon size={17} color={Colors.ink400} />
                <TextInput
                  style={styles.textInput}
                  placeholder="Enter new password"
                  placeholderTextColor={Colors.ink400}
                  secureTextEntry={!showNew}
                  autoCapitalize="none"
                  autoComplete="new-password"
                  returnKeyType="next"
                  value={newPassword}
                  onFocus={() => handleFieldFocus('newPassword', 40)}
                  onSubmitEditing={() =>
                    confirmPasswordInputRef.current?.focus()
                  }
                  onChangeText={t => {
                    setNewPassword(t);
                    if (errorMsg) setErrorMsg('');
                  }}
                />
                <TouchableOpacity
                  onPress={() => setShowNew(!showNew)}
                  hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                  <Text style={styles.toggleText}>
                    {showNew ? 'Hide' : 'Show'}
                  </Text>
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
              <Text style={styles.hintText}>
                Use 8 or more characters with letters and numbers.
              </Text>
            </View>

            {/* Confirm Password */}
            <View
              onLayout={registerFieldLayout('confirmPassword')}
              style={[
                styles.fieldGroup,
                isSmallScreen && styles.fieldGroupCompact,
              ]}>
              <Text style={styles.fieldLabel}>Confirm password</Text>
              <View
                style={[
                  styles.inputBox,
                  isSmallScreen && styles.inputBoxCompact,
                ]}>
                <LockIcon size={17} color={Colors.ink400} />
                <TextInput
                  ref={confirmPasswordInputRef}
                  style={styles.textInput}
                  placeholder="Re-enter new password"
                  placeholderTextColor={Colors.ink400}
                  secureTextEntry={!showConfirm}
                  autoCapitalize="none"
                  autoComplete="new-password"
                  returnKeyType="done"
                  value={confirmPassword}
                  onFocus={() => handleFieldFocus('confirmPassword', 32)}
                  onSubmitEditing={handleReset}
                  onChangeText={t => {
                    setConfirmPassword(t);
                    if (errorMsg) setErrorMsg('');
                  }}
                />
                <TouchableOpacity
                  onPress={() => setShowConfirm(!showConfirm)}
                  hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                  <Text style={styles.toggleText}>
                    {showConfirm ? 'Hide' : 'Show'}
                  </Text>
                </TouchableOpacity>
              </View>
            </View>

            {Boolean(errorMsg || recoveryLinkError || (!isVerifyingLink && !hasRecoverySession)) && (
              <AuthStatusBanner
                tone="error"
                title={
                  recoveryLinkError || !hasRecoverySession
                    ? 'Reset Link Expired or Invalid'
                    : 'Password Update Issue'
                }
                message={
                  errorMsg ||
                  recoveryLinkError ||
                  'Your reset link has expired or did not include a verified session. Request a new reset link on Forgot Password.'
                }
                actionLabel={
                  recoveryLinkError ||
                  !hasRecoverySession ||
                  errorMsg.toLowerCase().includes('forgot password')
                    ? 'Request new reset link'
                    : undefined
                }
                onAction={
                  recoveryLinkError ||
                  !hasRecoverySession ||
                  errorMsg.toLowerCase().includes('forgot password')
                    ? handleRequestNewReset
                    : undefined
                }
              />
            )}

            <TouchableOpacity
              style={[
                styles.primaryButton,
                isSmallScreen && styles.primaryButtonCompact,
                (isSubmitting || isVerifyingLink) && { opacity: 0.65 },
              ]}
              onPress={handleReset}
              disabled={isSubmitting || isVerifyingLink}
              activeOpacity={0.85}>
              <Text style={styles.primaryButtonText}>
                {isVerifyingLink
                  ? 'Verifying link...'
                  : isSubmitting
                    ? 'Updating...'
                    : 'Reset password'}
              </Text>
            </TouchableOpacity>

            <View
              style={[
                styles.switchRow,
                isSmallScreen && styles.switchRowCompact,
              ]}>
              <Text style={styles.switchText}>Changed your mind? </Text>
              <TouchableOpacity onPress={handleCancelToSignIn}>
                <Text style={styles.switchLink}>Back to sign in</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: Colors.paper,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
  },
  heroWrap: {
    flex: 1,
  },
  sheet: {
    zIndex: 2,
    backgroundColor: Colors.paper,
    borderTopLeftRadius: Radii.xl,
    borderTopRightRadius: Radii.xl,
    paddingHorizontal: 22,
    paddingTop: 20,
    ...Shadows.modal,
  },
  sheetCompact: {
    paddingHorizontal: 18,
    paddingTop: 16,
  },
  sheetInner: {
    width: '100%',
    maxWidth: 460,
    alignSelf: 'center',
  },
  fieldGroup: {
    marginBottom: 12,
  },
  fieldGroupCompact: {
    marginBottom: 10,
  },
  fieldLabel: {
    fontFamily: Fonts.sansSemiBold,
    fontSize: 12.5,
    color: Colors.ink800,
    marginBottom: 5,
  },
  inputBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: Colors.sand50,
    borderWidth: 1.5,
    borderColor: Colors.borderSubtle,
    borderRadius: Radii.md,
    paddingHorizontal: 13,
    height: 46,
  },
  inputBoxCompact: {
    height: 42,
  },
  textInput: {
    flex: 1,
    fontFamily: Fonts.sansMedium,
    fontSize: 14,
    color: Colors.ink900,
    paddingVertical: 0,
  },
  toggleText: {
    fontFamily: Fonts.sansBold,
    fontSize: 12,
    color: Colors.terracotta,
  },
  meterRow: {
    flexDirection: 'row',
    gap: 5,
    marginTop: 7,
  },
  meterBar: {
    flex: 1,
    height: 4,
    borderRadius: 2,
    backgroundColor: Colors.ink200,
  },
  hintText: {
    fontFamily: Fonts.sans,
    fontSize: 11.5,
    color: Colors.ink500,
    marginTop: 5,
  },
  primaryButton: {
    backgroundColor: Colors.terracotta,
    borderRadius: Radii.md,
    paddingVertical: 13,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 6,
    ...Shadows.subtle,
  },
  primaryButtonCompact: {
    paddingVertical: 11.5,
  },
  primaryButtonText: {
    fontFamily: Fonts.sansBold,
    fontSize: 15,
    color: '#ffffff',
  },
  switchRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 16,
  },
  switchRowCompact: {
    marginTop: 12,
  },
  switchText: {
    fontFamily: Fonts.sans,
    fontSize: 13,
    color: Colors.ink500,
  },
  switchLink: {
    fontFamily: Fonts.sansBold,
    fontSize: 13,
    color: Colors.terracotta,
  },
});
