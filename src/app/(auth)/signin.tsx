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
import { getSafeBottomPadding } from '@/hooks/useKeyboardLift';
import { validateEmail, validatePassword } from '@/utils/authValidation';
import { router, useLocalSearchParams } from 'expo-router';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Dimensions,
  Keyboard,
  LayoutChangeEvent,
  Platform,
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
  const { pendingEmail, confirmSent } = useLocalSearchParams<{
    pendingEmail?: string;
    confirmSent?: string;
  }>();
  const initialEmail = typeof pendingEmail === 'string' ? pendingEmail : '';
  const initialConfirmSent = confirmSent === '1';

  return (
    <SignInContent
      key={`${initialEmail}_${initialConfirmSent ? '1' : '0'}`}
      initialEmail={initialEmail}
      initialConfirmSent={initialConfirmSent}
    />
  );
}

function SignInContent({
  initialEmail,
  initialConfirmSent,
}: {
  initialEmail: string;
  initialConfirmSent: boolean;
}) {
  const insets = useSafeAreaInsets();
  const { height: windowHeight } = useWindowDimensions();
  const { signIn, signInWithGoogle, resendConfirmationEmail } = useAuth();
  const { showToast } = useToast();

  const passwordInputRef = useRef<React.ElementRef<typeof TextInput>>(null);
  const scrollViewRef = useRef<React.ElementRef<typeof ScrollView>>(null);
  const initialHeightRef = useRef(0);
  const currentHeightRef = useRef(0);
  const sheetTopRef = useRef(0);
  const emailGroupLayoutRef = useRef({ y: 0, height: 74 });
  const passwordGroupLayoutRef = useRef({ y: 86, height: 74 });
  const focusedFieldRef = useRef<'email' | 'password' | null>(null);
  const lastKbMetricsRef = useRef<{ height: number; screenY: number } | null>(
    null
  );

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
  const [keyboardPadding, setKeyboardPadding] = useState(0);
  const [isKeyboardOpen, setIsKeyboardOpen] = useState(false);
  const [authBanner, setAuthBanner] = useState<{
    tone: AuthBannerTone;
    title: string;
    message: string;
    resendTargetEmail?: string;
  } | null>(() => {
    if (initialConfirmSent && initialEmail) {
      return {
        tone: 'info',
        title: 'Confirm Your Email',
        message: `Confirmation link sent to ${initialEmail}. Open it in your inbox before signing in (also check Spam).`,
        resendTargetEmail: initialEmail,
      };
    }
    return null;
  });

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = setInterval(() => {
      setResendCooldown(prev => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [resendCooldown]);

  const isSmallScreen = windowHeight < 700;
  const baseBottomPadding = getSafeBottomPadding(insets.bottom, isSmallScreen);

  const computeKeyboardPadding = useCallback(
    (kbHeight: number, kbScreenY: number, rootHeight: number) => {
      if (kbHeight <= 0) return 0;

      const shrankBy = Math.max(0, initialHeightRef.current - rootHeight);
      const baseLift = Math.max(0, kbHeight - shrankBy);

      if (Platform.OS !== 'android') {
        return baseLift;
      }

      const screenH = Dimensions.get('screen').height;
      const kbBottom = kbScreenY + kbHeight;
      const windowBottomGap =
        kbScreenY > 0 && screenH > kbBottom ? screenH - kbBottom : 0;

      let missingNavGap = 0;
      if (shrankBy < 24) {
        if (windowBottomGap > 4) {
          missingNavGap = Math.max(
            insets.bottom,
            Math.min(windowBottomGap, 72)
          );
        } else if (kbScreenY <= 0) {
          missingNavGap = insets.bottom;
        }
      }

      return baseLift + missingNavGap;
    },
    [insets.bottom]
  );

  const scrollFocusedFieldIntoView = useCallback(
    (field: 'email' | 'password', kbPad: number) => {
      const rootH = currentHeightRef.current || windowHeight;
      const visibleBottom = rootH - kbPad;
      const fieldLayout =
        field === 'email'
          ? emailGroupLayoutRef.current
          : passwordGroupLayoutRef.current;
      const fieldTop = sheetTopRef.current + fieldLayout.y;
      const fieldBottom = fieldTop + fieldLayout.height;

      // Keep the focused field comfortably above the keyboard without ever pushing it above insets.top
      const desiredMarginBelow = field === 'email' ? 40 : 28;
      const minScrollToClearKb = Math.max(
        0,
        fieldBottom + desiredMarginBelow - visibleBottom
      );
      const maxScrollKeepTopVisible = Math.max(0, fieldTop - (insets.top + 16));
      const targetY = Math.min(minScrollToClearKb, maxScrollKeepTopVisible);

      scrollViewRef.current?.scrollTo({
        y: targetY,
        animated: true,
      });
    },
    [insets.top, windowHeight]
  );

  useEffect(() => {
    const showEvent =
      Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvent =
      Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';

    const showSub = Keyboard.addListener(showEvent, e => {
      setIsKeyboardOpen(true);
      const kbHeight = e.endCoordinates?.height ?? 0;
      const kbScreenY = e.endCoordinates?.screenY ?? 0;
      lastKbMetricsRef.current = { height: kbHeight, screenY: kbScreenY };

      requestAnimationFrame(() => {
        const nextPad = computeKeyboardPadding(
          kbHeight,
          kbScreenY,
          currentHeightRef.current
        );
        setKeyboardPadding(nextPad);
        const activeField = focusedFieldRef.current;
        if (activeField) {
          setTimeout(() => {
            scrollFocusedFieldIntoView(activeField, nextPad);
          }, 60);
        }
      });
    });

    const hideSub = Keyboard.addListener(hideEvent, () => {
      setIsKeyboardOpen(false);
      focusedFieldRef.current = null;
      lastKbMetricsRef.current = null;
      setKeyboardPadding(0);
      scrollViewRef.current?.scrollTo({ y: 0, animated: true });
    });

    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, [computeKeyboardPadding, scrollFocusedFieldIntoView]);

  const handleRootLayout = (e: LayoutChangeEvent) => {
    const h = e.nativeEvent.layout.height;
    currentHeightRef.current = h;
    if (h > initialHeightRef.current) {
      initialHeightRef.current = h;
    }
    if (lastKbMetricsRef.current) {
      const nextPad = computeKeyboardPadding(
        lastKbMetricsRef.current.height,
        lastKbMetricsRef.current.screenY,
        h
      );
      setKeyboardPadding(nextPad);
      const activeField = focusedFieldRef.current;
      if (activeField) {
        requestAnimationFrame(() => {
          scrollFocusedFieldIntoView(activeField, nextPad);
        });
      }
    }
  };

  const handleResendConfirmation = async (targetEmail: string) => {
    if (isResending || resendCooldown > 0) return;
    setIsResending(true);
    const res = await resendConfirmationEmail(targetEmail);
    setIsResending(false);

    if (res.error) {
      setAuthBanner({
        tone: res.rateLimited ? 'warning' : 'error',
        title: res.rateLimited ? 'Email Rate Limit Reached' : 'Resend Failed',
        message: res.error,
      });
      showToast(res.error);
      return;
    }

    setResendCooldown(60);
    setAuthBanner({
      tone: 'success',
      title: 'Confirmation Email Sent',
      message: `A fresh verification link was sent to ${targetEmail}. Check your inbox and Spam folder.`,
      resendTargetEmail: targetEmail,
    });
    showToast('Verification email resent!');
  };

  const handleSignIn = async () => {
    const cleanEmail = email.trim();
    const nextEmailErr = validateEmail(cleanEmail);
    const nextPasswordErr = validatePassword(password);

    setEmailTouched(true);
    setPasswordTouched(true);
    setEmailError(nextEmailErr);
    setPasswordError(nextPasswordErr);

    if (nextEmailErr || nextPasswordErr || isSubmitting) {
      return;
    }

    Keyboard.dismiss();
    setAuthBanner(null);
    setIsSubmitting(true);
    const result = await signIn(cleanEmail, password);
    setIsSubmitting(false);

    if (result.error) {
      setAuthBanner({
        tone: result.rateLimited ? 'warning' : 'error',
        title: result.emailNotConfirmed
          ? 'Email Verification Required'
          : result.rateLimited
            ? 'Email Rate Limit Reached'
            : 'Sign In Failed',
        message: result.error,
        resendTargetEmail: result.emailNotConfirmed ? cleanEmail : undefined,
      });
      showToast(result.error);
      return;
    }

    showToast(`Welcome back, ${cleanEmail.split('@')[0]}!`);
    router.replace('/');
  };

  const handleGoogleSignIn = async () => {
    if (isSubmitting) return;
    Keyboard.dismiss();
    setAuthBanner(null);
    setIsSubmitting(true);
    const { error, cancelled } = await signInWithGoogle();
    setIsSubmitting(false);

    if (error) {
      setAuthBanner({
        tone: 'error',
        title: 'Google Sign-In Failed',
        message: error,
      });
      showToast(error);
      return;
    }

    if (!cancelled) {
      showToast('Signed in with Google!');
      router.replace('/');
    }
  };

  const sheetBottomPadding = isKeyboardOpen
    ? keyboardPadding > 0
      ? keyboardPadding + 12
      : 16
    : baseBottomPadding;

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
          onLayout={e => {
            sheetTopRef.current = e.nativeEvent.layout.y;
          }}
          style={[
            styles.sheet,
            isSmallScreen && styles.sheetCompact,
            { paddingBottom: sheetBottomPadding },
          ]}>
          <View style={styles.sheetInner}>
            {/* Email Field */}
            <View
              onLayout={e => {
                emailGroupLayoutRef.current = {
                  y: e.nativeEvent.layout.y,
                  height: e.nativeEvent.layout.height,
                };
              }}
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
                  onFocus={() => {
                    focusedFieldRef.current = 'email';
                    scrollFocusedFieldIntoView('email', keyboardPadding);
                  }}
                  onBlur={() => {
                    setEmailTouched(true);
                    setEmailError(validateEmail(email));
                  }}
                  onSubmitEditing={() => passwordInputRef.current?.focus()}
                  onChangeText={t => {
                    setEmail(t);
                    if (authBanner?.tone === 'error') {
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
              onLayout={e => {
                passwordGroupLayoutRef.current = {
                  y: e.nativeEvent.layout.y,
                  height: e.nativeEvent.layout.height,
                };
              }}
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
                  onFocus={() => {
                    focusedFieldRef.current = 'password';
                    scrollFocusedFieldIntoView('password', keyboardPadding);
                  }}
                  onBlur={() => {
                    setPasswordTouched(true);
                    setPasswordError(validatePassword(password));
                  }}
                  onSubmitEditing={handleSignIn}
                  onChangeText={t => {
                    setPassword(t);
                    if (authBanner?.tone === 'error') {
                      setAuthBanner(null);
                    }
                    if (passwordTouched || passwordError) {
                      setPasswordError(validatePassword(t));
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
              {Boolean(passwordError) ? (
                <Text style={styles.fieldErrorText}>{passwordError}</Text>
              ) : (
                <Text style={styles.fieldHintText}>
                  Must be at least 8 characters with letters and numbers.
                </Text>
              )}
            </View>

            {/* Forgot Password Link */}
            <TouchableOpacity
              style={styles.forgotButton}
              onPress={() => router.push('/(auth)/forgot' as any)}>
              <Text style={styles.forgotText}>Forgot password?</Text>
            </TouchableOpacity>

            {Boolean(authBanner) && authBanner && (
              <AuthStatusBanner
                tone={authBanner.tone}
                title={authBanner.title}
                message={authBanner.message}
                actionLabel={
                  authBanner.resendTargetEmail
                    ? isResending
                      ? 'Sending...'
                      : resendCooldown > 0
                        ? `Resend email (${resendCooldown}s)`
                        : 'Resend confirmation email'
                    : undefined
                }
                actionDisabled={isResending || resendCooldown > 0}
                onAction={
                  authBanner.resendTargetEmail
                    ? () =>
                        handleResendConfirmation(authBanner.resendTargetEmail!)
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
                onPress={() => router.push('/(auth)/signup' as any)}>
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
  fieldHintText: {
    fontFamily: Fonts.sans,
    fontSize: 11,
    color: Colors.ink500,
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
