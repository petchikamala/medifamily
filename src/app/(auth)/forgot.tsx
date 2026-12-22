import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  TouchableWithoutFeedback,
  StyleSheet,
  Keyboard,
  Animated,
} from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MailIcon } from '@/components/common/SvgIcons';
import { AuthHeader } from '@/components/auth/AuthHeader';
import {
  AuthBannerTone,
  AuthStatusBanner,
} from '@/components/auth/AuthStatusBanner';
import { Colors, Fonts, Radii, Shadows } from '@/constants/theme';
import { useToast } from '@/components/common/Toast';
import { useAuth } from '@/context/AuthContext';
import { validateEmail } from '@/utils/authValidation';
import {
  getSafeBottomPadding,
  useKeyboardLift,
} from '@/hooks/useKeyboardLift';

export default function ForgotPasswordScreen() {
  const insets = useSafeAreaInsets();
  const { sendPasswordReset } = useAuth();
  const { showToast } = useToast();

  const [email, setEmail] = useState('');
  const [emailError, setEmailError] = useState('');
  const [emailTouched, setEmailTouched] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [authBanner, setAuthBanner] = useState<{
    tone: AuthBannerTone;
    title: string;
    message: string;
  } | null>(null);

  const { keyboardLift, handleRootLayout, handleSheetLayout } = useKeyboardLift(
    { topSafeOffset: insets.top + 8 }
  );
  const baseBottomPadding = getSafeBottomPadding(insets.bottom);

  const handleSendReset = async () => {
    const cleanEmail = email.trim();
    const nextEmailErr = validateEmail(cleanEmail);

    setEmailTouched(true);
    setEmailError(nextEmailErr);

    if (nextEmailErr || isSubmitting) {
      return;
    }

    Keyboard.dismiss();
    setAuthBanner(null);
    setIsSubmitting(true);
    const result = await sendPasswordReset(cleanEmail);
    setIsSubmitting(false);

    if (result.error) {
      setAuthBanner({
        tone: result.rateLimited ? 'warning' : 'error',
        title: result.rateLimited ? 'Email Rate Limit Reached' : 'Reset Failed',
        message: result.error,
      });
      showToast(result.error);
      return;
    }

    setAuthBanner({
      tone: 'success',
      title: 'Reset Link Dispatched',
      message: `Check ${cleanEmail} (including Spam) and open the Reset Password link on this device.`,
    });
    showToast(
      `Reset link sent to ${cleanEmail}! Open the email link on this device.`
    );
  };

  return (
    <View style={styles.screen} onLayout={handleRootLayout}>
      {/* Top Hero Background (fills upper space above the bottom sheet) */}
      <TouchableWithoutFeedback onPress={Keyboard.dismiss} accessible={false}>
        <View style={styles.heroWrap}>
          <AuthHeader
            title="Forgot your password?"
            subtitle="Enter your registered email and we’ll dispatch a secure recovery link."
            fillAvailable
            onBack={() => router.back()}
          />
        </View>
      </TouchableWithoutFeedback>

      {/* Bottom Sheet: anchored at bottom initially, slides up smoothly like Instagram share sheet */}
      <Animated.View
        onLayout={handleSheetLayout}
        style={[
          styles.sheet,
          {
            paddingBottom: baseBottomPadding,
            transform: [{ translateY: keyboardLift }],
          },
        ]}>
        <View style={styles.sheetInner}>
          <View style={styles.fieldGroup}>
            <Text style={styles.fieldLabel}>Registered Email</Text>
            <View
              style={[
                styles.inputBox,
                Boolean(emailError) && styles.inputBoxError,
              ]}>
              <MailIcon
                size={17}
                color={emailError ? Colors.alert : Colors.ink400}
              />
              <TextInput
                style={styles.textInput}
                placeholder="name@example.com"
                placeholderTextColor={Colors.ink400}
                keyboardType="email-address"
                autoCapitalize="none"
                autoComplete="email"
                returnKeyType="done"
                value={email}
                onBlur={() => {
                  setEmailTouched(true);
                  setEmailError(validateEmail(email));
                }}
                onSubmitEditing={handleSendReset}
                onChangeText={t => {
                  setEmail(t);
                  if (authBanner) setAuthBanner(null);
                  if (emailTouched || emailError) {
                    setEmailError(validateEmail(t));
                  }
                }}
              />
            </View>
            {Boolean(emailError) ? (
              <Text style={styles.fieldErrorText}>{emailError}</Text>
            ) : (
              <Text style={styles.fieldHintText}>
                We will send a password recovery link to this address.
              </Text>
            )}
          </View>

          {Boolean(authBanner) && authBanner && (
            <AuthStatusBanner
              tone={authBanner.tone}
              title={authBanner.title}
              message={authBanner.message}
            />
          )}

          <TouchableOpacity
            style={[styles.primaryButton, isSubmitting && { opacity: 0.65 }]}
            onPress={handleSendReset}
            disabled={isSubmitting}
            activeOpacity={0.85}>
            <Text style={styles.primaryButtonText}>
              {isSubmitting ? 'Sending...' : 'Send reset link'}
            </Text>
          </TouchableOpacity>

          <View style={styles.switchRow}>
            <Text style={styles.switchText}>Remembered it? </Text>
            {Boolean(authBanner) && authBanner && (
            <AuthStatusBanner
              tone={authBanner.tone}
              title={authBanner.title}
              message={authBanner.message}
            />
          )}

          <TouchableOpacity onPress={() => router.push('/(auth)/signin' as any)}>
              <Text style={styles.switchLink}>Sign in</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* White backing skirt below sheet so upward slide never reveals a seam */}
        <View style={styles.keyboardSkirt} pointerEvents="none" />
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: Colors.terracottaDark,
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
    paddingTop: 24,
    ...Shadows.modal,
  },
  sheetInner: {
    width: '100%',
    maxWidth: 460,
    alignSelf: 'center',
  },
  keyboardSkirt: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: '100%',
    height: 450,
    backgroundColor: Colors.paper,
  },
  fieldGroup: {
    marginBottom: 16,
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
    height: 48,
  },
  inputBoxError: {
    borderColor: Colors.alert,
    backgroundColor: Colors.alertSoft,
  },
  fieldErrorText: {
    fontFamily: Fonts.sansMedium,
    fontSize: 11.5,
    color: Colors.alert,
    marginTop: 5,
  },
  fieldHintText: {
    fontFamily: Fonts.sans,
    fontSize: 11,
    color: Colors.ink500,
    marginTop: 5,
  },
  textInput: {
    flex: 1,
    fontFamily: Fonts.sansMedium,
    fontSize: 14.5,
    color: Colors.ink900,
    paddingVertical: 0,
  },
  primaryButton: {
    backgroundColor: Colors.terracotta,
    borderRadius: Radii.md,
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
    ...Shadows.subtle,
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
    marginTop: 18,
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
