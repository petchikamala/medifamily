import { AuthHeader } from '@/components/auth/AuthHeader';
import {
  AuthBannerTone,
  AuthStatusBanner,
} from '@/components/auth/AuthStatusBanner';
import {
  GoogleLogo,
  LockIcon,
  MailIcon,
} from '@/components/common/SvgIcons';
import { useToast } from '@/components/common/Toast';
import { Colors, Fonts, Radii, Shadows } from '@/constants/theme';
import { useAuth } from '@/context/AuthContext';
import { useAuthKeyboardScroll } from '@/hooks/useAuthKeyboardScroll';
import { validateEmail } from '@/utils/authValidation';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import React, { useCallback, useEffect, useRef, useState } from 'react';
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

export default function SignInScreen() {
  const { pendingEmail, passwordReset } = useLocalSearchParams<{
    pendingEmail?: string;
    passwordReset?: string;
  }>();
  const initialEmail = typeof pendingEmail === 'string' ? pendingEmail : '';
  const initialPasswordReset = passwordReset === '1';

  return (
    <SignInContent
      key={`${initialEmail}_${initialPasswordReset ? '1' : '0'}`}
      initialEmail={initialEmail}
      initialPasswordReset={initialPasswordReset}
    />
  );
}

function SignInContent({
  initialEmail,
  initialPasswordReset,
}: {
  initialEmail: string;
  initialPasswordReset: boolean;
}) {
  const insets = useSafeAreaInsets();
  const { height: windowHeight } = useWindowDimensions();
  const {
    signIn,
    signInWithGoogle,
    resendConfirmationEmail,
    emailConfirmationNotice,
    clearEmailConfirmationNotice,
  } = useAuth();
  const { showToast } = useToast();

  const passwordInputRef = useRef<React.ElementRef<typeof TextInput>>(null);

  const [email, setEmail] = useState(initialEmail);
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [emailError, setEmailError] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [emailTouched, setEmailTouched] = useState(false);
  const [passwordTouched, setPasswordTouched] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isResending, setIsResending] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(0);
  const [authBanner, setAuthBanner] = useState<{
    tone: AuthBannerTone;
    title: string;
    message: string;
    resendTargetEmail?: string;
  } | null>(() => {
    if (initialPasswordReset) {
      return {
        tone: 'success',
        title: 'Password Updated!',
        message:
          'Your password has been changed. Enter your new password below to sign in.',
      };
    }
    return null;
  });

  useFocusEffect(
    useCallback(() => {
      return () => {
        clearEmailConfirmationNotice();
      };
    }, [clearEmailConfirmationNotice])
  );

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = setInterval(() => {
      setResendCooldown(prev => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [resendCooldown]);

  const isSmallScreen = windowHeight < 700;
  const {
    scrollViewRef,
    isKeyboardOpen,
    sheetBottomPadding,
    handleRootLayout,
    handleSheetLayout,
    registerFieldLayout,
    handleFieldFocus,
  } = useAuthKeyboardScroll<'email' | 'password'>(
    {
      email: { y: 0, height: 74 },
      password: { y: 86, height: 74 },
    },
    {
      insetTop: insets.top,
      insetBottom: insets.bottom,
      windowHeight,
      compact: isSmallScreen,
    }
  );

  const handleResendConfirmation = async (targetEmail: string) => {
    const cleanTarget = targetEmail.trim();
    if (!cleanTarget) {
      setEmailTouched(true);
      setEmailError('Enter your email address first.');
      showToast('Enter your email address first.');
      return;
    }
    if (isResending || resendCooldown > 0) return;
    clearEmailConfirmationNotice();
    setIsResending(true);
    const res = await resendConfirmationEmail(cleanTarget);
    setIsResending(false);

    if (res.error) {
      setAuthBanner({
        tone: res.rateLimited ? 'warning' : 'error',
        title: res.rateLimited ? 'Too Many Requests' : 'Could Not Resend Email',
        message: res.error,
      });
      return;
    }

    setResendCooldown(60);
    setAuthBanner({
      tone: 'success',
      title: 'Confirmation Email Sent',
      message: `A fresh confirmation link was sent to ${cleanTarget}. Check your inbox and Spam folder.`,
      resendTargetEmail: cleanTarget,
    });
    showToast('Confirmation email resent!');
  };

  const handleSignIn = async () => {
    const cleanEmail = email.trim();
    const nextEmailErr = validateEmail(cleanEmail);
    const nextPasswordErr = password ? '' : 'Password is required.';

    setEmailTouched(true);
    setPasswordTouched(true);
    setEmailError(nextEmailErr);
    setPasswordError(nextPasswordErr);

    if (nextEmailErr || nextPasswordErr || isSubmitting) {
      return;
    }

    Keyboard.dismiss();
    clearEmailConfirmationNotice();
    setAuthBanner(null);
    setIsSubmitting(true);
    const result = await signIn(cleanEmail, password);
    setIsSubmitting(false);

    if (result.error) {
      setAuthBanner({
        tone: result.rateLimited ? 'warning' : 'error',
        title: result.emailNotConfirmed
          ? 'Email Not Verified Yet'
          : result.rateLimited
            ? 'Too Many Requests'
            : 'Sign In Failed',
        message: result.error,
        resendTargetEmail: result.emailNotConfirmed ? cleanEmail : undefined,
      });
      return;
    }

    showToast(`Welcome back, ${cleanEmail.split('@')[0]}!`);
    router.replace('/');
  };

  const handleGoogleSignIn = async () => {
    if (isSubmitting) return;
    Keyboard.dismiss();
    clearEmailConfirmationNotice();
    setAuthBanner(null);
    setIsSubmitting(true);
    const { error, cancelled } = await signInWithGoogle('signin');
    setIsSubmitting(false);

    if (error) {
      setAuthBanner({
        tone: 'error',
        title: 'Google Sign-In Failed',
        message: error,
      });
      return;
    }

    if (!cancelled) {
      showToast('Signed in with Google!');
      router.replace('/');
    }
  };

  const visibleBanner =
    authBanner ??
    (emailConfirmationNotice
      ? emailConfirmationNotice.confirmed
        ? {
          tone: 'success' as AuthBannerTone,
          title: 'Email Verified!',
          message:
            'Your email is confirmed. Enter your email and password below to sign in.',
        }
        : emailConfirmationNotice.isExpiredOrUsed
          ? {
            tone: 'warning' as AuthBannerTone,
            title: 'Confirmation Link Expired or Already Used',
            message:
              'This link expired or was already verified by your email app. Try signing in below — or enter your email and request a fresh link.',
            resendTargetEmail: email.trim(),
          }
          : {
            tone: 'error' as AuthBannerTone,
            title: 'Confirmation Failed',
            message:
              'Could not verify your confirmation link. Enter your email and request a new confirmation email below.',
            resendTargetEmail: email.trim(),
          }
      : null);

  return (
    <View style={styles.screen} onLayout={handleRootLayout}>
      <ScrollView
        ref={scrollViewRef}
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        bounces={false}>
        {/* Hero Header fills remaining upper space cleanly above the bottom sheet */}
        <View style={styles.heroWrap}>
          <AuthHeader
            title="Welcome back"
            subtitle="Sign in to access AI health chats and records for your family."
            compact={isSmallScreen || isKeyboardOpen}
            fillAvailable
          />
        </View>

        {/* Bottom Sheet: anchored cleanly at the bottom without off-screen shifting */}
        <View
          onLayout={handleSheetLayout}
          style={[
            styles.sheet,
            isSmallScreen && styles.sheetCompact,
            { paddingBottom: sheetBottomPadding },
          ]}>
          <View style={styles.sheetInner}>
            {/* Email Field */}
            <View
              onLayout={registerFieldLayout('email')}
              style={[
                styles.fieldGroup,
                isSmallScreen && styles.fieldGroupCompact,
              ]}>
              <Text style={styles.fieldLabel}>Email address</Text>
              <View
                style={[
                  styles.inputBox,
                  isSmallScreen && styles.inputBoxCompact,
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
                  returnKeyType="next"
                  value={email}
                  onFocus={() => handleFieldFocus('email', 40)}
                  onBlur={() => {
                    setEmailTouched(true);
                    setEmailError(validateEmail(email));
                  }}
                  onSubmitEditing={() => passwordInputRef.current?.focus()}
                  onChangeText={t => {
                    setEmail(t);
                    clearEmailConfirmationNotice();
                    if (
                      authBanner?.tone === 'error' ||
                      authBanner?.tone === 'warning'
                    ) {
                      setAuthBanner(null);
                    }
                    if (emailTouched || emailError) {
                      setEmailError(validateEmail(t));
                    }
                  }}
                />
              </View>
              {Boolean(emailError) && (
                <Text style={styles.fieldErrorText}>{emailError}</Text>
              )}
            </View>

            {/* Password Field */}
            <View
              onLayout={registerFieldLayout('password')}
              style={[
                styles.fieldGroup,
                isSmallScreen && styles.fieldGroupCompact,
              ]}>
              <Text style={styles.fieldLabel}>Password</Text>
              <View
                style={[
                  styles.inputBox,
                  isSmallScreen && styles.inputBoxCompact,
                  Boolean(passwordError) && styles.inputBoxError,
                ]}>
                <LockIcon
                  size={17}
                  color={passwordError ? Colors.alert : Colors.ink400}
                />
                <TextInput
                  ref={passwordInputRef}
                  style={styles.textInput}
                  placeholder="Enter your password"
                  placeholderTextColor={Colors.ink400}
                  secureTextEntry={!showPassword}
                  autoCapitalize="none"
                  autoComplete="password"
                  returnKeyType="done"
                  value={password}
                  onFocus={() => handleFieldFocus('password', 28)}
                  onBlur={() => {
                    setPasswordTouched(true);
                    setPasswordError(password ? '' : 'Password is required.');
                  }}
                  onSubmitEditing={handleSignIn}
                  onChangeText={t => {
                    setPassword(t);
                    clearEmailConfirmationNotice();
                    if (
                      authBanner?.tone === 'error' ||
                      authBanner?.tone === 'warning'
                    ) {
                      setAuthBanner(null);
                    }
                    if (passwordTouched || passwordError) {
                      setPasswordError(t ? '' : 'Password is required.');
                    }
                  }}
                />
                <TouchableOpacity
                  onPress={() => setShowPassword(!showPassword)}
                  hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                  <Text style={styles.toggleText}>
                    {showPassword ? 'Hide' : 'Show'}
                  </Text>
                </TouchableOpacity>
              </View>
              {Boolean(passwordError) && (
                <Text style={styles.fieldErrorText}>{passwordError}</Text>
              )}
            </View>

            {/* Forgot Password Link */}
            <TouchableOpacity
              style={styles.forgotButton}
              onPress={() => {
                clearEmailConfirmationNotice();
                router.push('/(auth)/forgot' as any);
              }}>
              <Text style={styles.forgotText}>Forgot password?</Text>
            </TouchableOpacity>

            {Boolean(visibleBanner) && visibleBanner && (
              <AuthStatusBanner
                tone={visibleBanner.tone}
                title={visibleBanner.title}
                message={visibleBanner.message}
                actionLabel={
                  visibleBanner.resendTargetEmail !== undefined
                    ? isResending
                      ? 'Sending...'
                      : resendCooldown > 0
                        ? `Resend link (${resendCooldown}s)`
                        : 'Resend confirmation email'
                    : undefined
                }
                actionDisabled={isResending || resendCooldown > 0}
                onAction={
                  visibleBanner.resendTargetEmail !== undefined
                    ? () =>
                      handleResendConfirmation(
                        visibleBanner.resendTargetEmail ?? ''
                      )
                    : undefined
                }
              />
            )}

            {/* Sign In Primary Button */}
            <TouchableOpacity
              style={[
                styles.primaryButton,
                isSmallScreen && styles.primaryButtonCompact,
                isSubmitting && { opacity: 0.65 },
              ]}
              onPress={handleSignIn}
              disabled={isSubmitting}
              activeOpacity={0.85}>
              <Text style={styles.primaryButtonText}>
                {isSubmitting ? 'Signing in...' : 'Sign In'}
              </Text>
            </TouchableOpacity>

            {/* Divider */}
            <View
              style={[
                styles.dividerRow,
                isSmallScreen && styles.dividerRowCompact,
              ]}>
              <View style={styles.dividerLine} />
              <Text style={styles.dividerText}>or continue with</Text>
              <View style={styles.dividerLine} />
            </View>

            {/* Google Button */}
            <TouchableOpacity
              style={[
                styles.googleButton,
                isSmallScreen && styles.googleButtonCompact,
                isSubmitting && { opacity: 0.65 },
              ]}
              onPress={handleGoogleSignIn}
              disabled={isSubmitting}
              activeOpacity={0.8}>
              <GoogleLogo size={19} />
              <Text style={styles.googleButtonText}>Sign in with Google</Text>
            </TouchableOpacity>

            {/* Switch Link */}
            <View
              style={[
                styles.switchRow,
                isSmallScreen && styles.switchRowCompact,
              ]}>
              <Text style={styles.switchText}>New to Medi Family? </Text>
              <TouchableOpacity
                onPress={() => {
                  clearEmailConfirmationNotice();
                  router.push('/(auth)/signup' as any);
                }}>
                <Text style={styles.switchLink}>Create an account</Text>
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
  inputBoxError: {
    borderColor: Colors.alert,
    backgroundColor: Colors.alertSoft,
  },
  fieldErrorText: {
    fontFamily: Fonts.sansMedium,
    fontSize: 11.5,
    color: Colors.alert,
    marginTop: 4,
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
  forgotButton: {
    alignSelf: 'flex-end',
    marginTop: -4,
    marginBottom: 12,
    paddingVertical: 2,
  },
  forgotText: {
    fontFamily: Fonts.sansSemiBold,
    fontSize: 12.5,
    color: Colors.terracotta,
  },
  primaryButton: {
    backgroundColor: Colors.terracotta,
    borderRadius: Radii.md,
    paddingVertical: 13,
    alignItems: 'center',
    justifyContent: 'center',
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
  dividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginVertical: 14,
  },
  dividerRowCompact: {
    marginVertical: 11,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: Colors.borderLight,
  },
  dividerText: {
    fontFamily: Fonts.sans,
    fontSize: 11.5,
    color: Colors.ink400,
  },
  googleButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    backgroundColor: '#ffffff',
    borderWidth: 1.5,
    borderColor: Colors.borderSubtle,
    borderRadius: Radii.md,
    paddingVertical: 12,
    ...Shadows.subtle,
  },
  googleButtonCompact: {
    paddingVertical: 10.5,
  },
  googleButtonText: {
    fontFamily: Fonts.sansSemiBold,
    fontSize: 14,
    color: Colors.ink900,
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
