import React, { useCallback, useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  Keyboard,
  LayoutChangeEvent,
} from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '@/context/AuthContext';
import {
  UserIcon,
  MailIcon,
  LockIcon,
  GoogleLogo,
} from '@/components/common/SvgIcons';
import { AuthHeader } from '@/components/auth/AuthHeader';
import {
  AuthBannerTone,
  AuthStatusBanner,
} from '@/components/auth/AuthStatusBanner';
import { Colors, Fonts, Radii, Shadows } from '@/constants/theme';
import { useToast } from '@/components/common/Toast';
import { getSafeBottomPadding } from '@/hooks/useKeyboardLift';
import {
  validateEmail,
  validateFullName,
  validatePassword,
} from '@/utils/authValidation';

export default function SignUpScreen() {
  const insets = useSafeAreaInsets();
  const {
    signUp,
    signInWithGoogle,
    resendConfirmationEmail,
    clearEmailConfirmationNotice,
  } = useAuth();
  const { showToast } = useToast();

  const scrollViewRef = useRef<React.ElementRef<typeof ScrollView>>(null);
  const emailInputRef = useRef<React.ElementRef<typeof TextInput>>(null);
  const passwordInputRef = useRef<React.ElementRef<typeof TextInput>>(null);
  const initialHeightRef = useRef(0);
  const currentHeightRef = useRef(0);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [nameError, setNameError] = useState('');
  const [emailError, setEmailError] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [nameTouched, setNameTouched] = useState(false);
  const [emailTouched, setEmailTouched] = useState(false);
  const [passwordTouched, setPasswordTouched] = useState(false);
  const [keyboardExtraPadding, setKeyboardExtraPadding] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [pendingConfirmEmail, setPendingConfirmEmail] = useState('');
  const [isResending, setIsResending] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(0);
  const [authBanner, setAuthBanner] = useState<{
    tone: AuthBannerTone;
    title: string;
    message: string;
    showSignInAction?: boolean;
  } | null>(null);

  useFocusEffect(
    useCallback(() => {
      clearEmailConfirmationNotice();
      return () => {
        setAuthBanner(null);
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

  useEffect(() => {
    const showEvent =
      Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvent =
      Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';

    const showSub = Keyboard.addListener(showEvent, e => {
      const kbHeight = e.endCoordinates?.height ?? 0;
      requestAnimationFrame(() => {
        const shrankBy = Math.max(
          0,
          initialHeightRef.current - currentHeightRef.current
        );
        const remaining = Math.max(0, kbHeight - shrankBy);
        setKeyboardExtraPadding(remaining > 0 ? remaining + 16 : 16);
      });
    });

    const hideSub = Keyboard.addListener(hideEvent, () => {
      setKeyboardExtraPadding(0);
    });

    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, []);

  const handleRootLayout = (e: LayoutChangeEvent) => {
    const h = e.nativeEvent.layout.height;
    currentHeightRef.current = h;
    if (h > initialHeightRef.current) {
      initialHeightRef.current = h;
    }
  };

  const scrollToField = (yOffset: number) => {
    setTimeout(() => {
      scrollViewRef.current?.scrollTo({ y: yOffset, animated: true });
    }, 140);
  };

  const calculateStrength = (p: string): number => {
    let s = 0;
    if (p.length >= 8) s++;
    if (/[a-z]/i.test(p) && /\d/.test(p)) s++;
    if (p.length >= 12 || /[^a-z0-9]/i.test(p)) s++;
    return s;
  };

  const strength = calculateStrength(password);

  const handleSignUp = async () => {
    const cleanName = name.trim();
    const cleanEmail = email.trim();

    const nextNameErr = validateFullName(cleanName);
    const nextEmailErr = validateEmail(cleanEmail);
    const nextPasswordErr = validatePassword(password);

    setNameTouched(true);
    setEmailTouched(true);
    setPasswordTouched(true);
    setNameError(nextNameErr);
    setEmailError(nextEmailErr);
    setPasswordError(nextPasswordErr);

    if (nextNameErr || nextEmailErr || nextPasswordErr || isSubmitting) {
      return;
    }

    Keyboard.dismiss();
    setAuthBanner(null);
    setIsSubmitting(true);
    const result = await signUp(cleanName, cleanEmail, password);
    setIsSubmitting(false);

    if (result.error) {
      setAuthBanner({
        tone: result.rateLimited ? 'warning' : 'error',
        title: result.rateLimited
          ? 'Too Many Requests'
          : result.userAlreadyExists
            ? 'Account Already Exists'
            : 'Could Not Create Account',
        message: result.error,
        showSignInAction: Boolean(result.userAlreadyExists),
      });
      return;
    }

    if (result.needsEmailConfirmation) {
      setPendingConfirmEmail(cleanEmail);
      setResendCooldown(60);
      setAuthBanner({
        tone: 'success',
        title: 'Confirmation Email Sent',
        message: `We sent a confirmation link to ${cleanEmail}. Open that link in your email to verify your account, then sign in.`,
      });
      showToast('Check your inbox to confirm your email.');
      return;
    }

    showToast(`Account created! Welcome to Medi Family, ${cleanName}.`);
    router.replace('/');
  };

  const handleResendConfirmation = async () => {
    if (!pendingConfirmEmail || isResending || resendCooldown > 0) return;
    setIsResending(true);
    const res = await resendConfirmationEmail(pendingConfirmEmail);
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
      title: 'Confirmation Email Resent',
      message: `A fresh confirmation link was sent to ${pendingConfirmEmail}. Check your inbox and Spam folder.`,
    });
    showToast('Confirmation email resent!');
  };

  const handleGoogleSignUp = async () => {
    if (isSubmitting) return;
    Keyboard.dismiss();
    setAuthBanner(null);
    setIsSubmitting(true);
    const { error, cancelled } = await signInWithGoogle('signup');
    setIsSubmitting(false);

    if (error) {
      setAuthBanner({
        tone: 'error',
        title: 'Google Sign-Up Failed',
        message: error,
      });
      return;
    }

    if (!cancelled) {
      showToast('Signed in with Google!');
      router.replace('/');
    }
  };

  const baseBottomPadding = getSafeBottomPadding(insets.bottom);

  return (
    <KeyboardAvoidingView
      onLayout={handleRootLayout}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={styles.keyboardView}>
      <ScrollView
        ref={scrollViewRef}
        contentContainerStyle={styles.scrollContainer}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        bounces={false}>
        {/* Brand Header with MediFamily Background Artwork */}
        <AuthHeader
          title="Create your account"
          subtitle="One secure encrypted vault for your whole family’s clinical records."
          compact
        />

        {/* Sheet Form */}
        <View
          style={[
            styles.sheet,
            {
              paddingBottom:
                keyboardExtraPadding > 0
                  ? keyboardExtraPadding
                  : baseBottomPadding,
            },
          ]}>
          <View style={styles.sheetInner}>
            {pendingConfirmEmail ? (
              <View style={styles.confirmInboxCard}>
                <View style={styles.confirmIconCircle}>
                  <MailIcon size={24} color={Colors.terracotta} />
                </View>
                <Text style={styles.confirmTitle}>Check your inbox</Text>
                <Text style={styles.confirmSubtitle}>
                  We sent a verification link to{' '}
                  <Text style={styles.confirmEmailText}>
                    {pendingConfirmEmail}
                  </Text>
                  . Tap the link in that email to verify your account, then sign
                  in.
                </Text>

                {Boolean(authBanner) && authBanner && (
                  <AuthStatusBanner
                    tone={authBanner.tone}
                    title={authBanner.title}
                    message={authBanner.message}
                  />
                )}

                <TouchableOpacity
                  style={styles.primaryButton}
                  onPress={() =>
                    router.replace({
                      pathname: '/(auth)/signin',
                      params: { pendingEmail: pendingConfirmEmail },
                    } as any)
                  }
                  activeOpacity={0.85}>
                  <Text style={styles.primaryButtonText}>Go to Sign In</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[
                    styles.secondaryButton,
                    (isResending || resendCooldown > 0) && { opacity: 0.6 },
                  ]}
                  onPress={handleResendConfirmation}
                  disabled={isResending || resendCooldown > 0}
                  activeOpacity={0.8}>
                  <Text style={styles.secondaryButtonText}>
                    {isResending
                      ? 'Sending...'
                      : resendCooldown > 0
                        ? `Resend link (${resendCooldown}s)`
                        : 'Resend confirmation email'}
                  </Text>
                </TouchableOpacity>

                <View style={styles.switchRow}>
                  <Text style={styles.switchText}>Wrong address? </Text>
                  <TouchableOpacity
                    onPress={() => {
                      setPendingConfirmEmail('');
                      setAuthBanner(null);
                    }}>
                    <Text style={styles.switchLink}>Use a different email</Text>
                  </TouchableOpacity>
                </View>
              </View>
            ) : (
              <>
                {/* Full Name */}
            <View style={styles.fieldGroup}>
              <Text style={styles.fieldLabel}>Full Name</Text>
              <View
                style={[
                  styles.inputBox,
                  Boolean(nameError) && styles.inputBoxError,
                ]}>
                <UserIcon
                  size={17}
                  color={nameError ? Colors.alert : Colors.ink400}
                />
                <TextInput
                  style={styles.textInput}
                  placeholder="Your full name"
                  placeholderTextColor={Colors.ink400}
                  autoCapitalize="words"
                  autoComplete="name"
                  returnKeyType="next"
                  value={name}
                  onFocus={() => scrollToField(40)}
                  onBlur={() => {
                    setNameTouched(true);
                    setNameError(validateFullName(name));
                  }}
                  onSubmitEditing={() => emailInputRef.current?.focus()}
                  onChangeText={t => {
                    setName(t);
                    if (nameTouched || nameError) {
                      setNameError(validateFullName(t));
                    }
                  }}
                />
              </View>
              {Boolean(nameError) && (
                <Text style={styles.fieldErrorText}>{nameError}</Text>
              )}
            </View>

            {/* Email */}
            <View style={styles.fieldGroup}>
              <Text style={styles.fieldLabel}>Email address</Text>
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
                  ref={emailInputRef}
                  style={styles.textInput}
                  placeholder="name@example.com"
                  placeholderTextColor={Colors.ink400}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoComplete="email"
                  returnKeyType="next"
                  value={email}
                  onFocus={() => scrollToField(105)}
                  onBlur={() => {
                    setEmailTouched(true);
                    setEmailError(validateEmail(email));
                  }}
                  onSubmitEditing={() => passwordInputRef.current?.focus()}
                  onChangeText={t => {
                    setEmail(t);
                    if (authBanner) setAuthBanner(null);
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

            {/* Password */}
            <View style={styles.fieldGroup}>
              <Text style={styles.fieldLabel}>Password</Text>
              <View
                style={[
                  styles.inputBox,
                  Boolean(passwordError) && styles.inputBoxError,
                ]}>
                <LockIcon
                  size={17}
                  color={passwordError ? Colors.alert : Colors.ink400}
                />
                <TextInput
                  ref={passwordInputRef}
                  style={styles.textInput}
                  placeholder="Create a strong password"
                  placeholderTextColor={Colors.ink400}
                  secureTextEntry={!showPassword}
                  autoCapitalize="none"
                  autoComplete="new-password"
                  returnKeyType="done"
                  value={password}
                  onFocus={() => scrollToField(185)}
                  onBlur={() => {
                    setPasswordTouched(true);
                    setPasswordError(validatePassword(password));
                  }}
                  onSubmitEditing={handleSignUp}
                  onChangeText={t => {
                    setPassword(t);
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

              {/* 3-Bar Strength Meter */}
              {password.length > 0 && (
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
              {Boolean(passwordError) ? (
                <Text style={styles.fieldErrorText}>{passwordError}</Text>
              ) : (
                <Text style={styles.hintText}>
                  Use 8 or more characters with letters and numbers.
                </Text>
              )}
            </View>

            {Boolean(authBanner) && authBanner && (
              <AuthStatusBanner
                tone={authBanner.tone}
                title={authBanner.title}
                message={authBanner.message}
                actionLabel={
                  authBanner.showSignInAction ? 'Go to Sign In' : undefined
                }
                onAction={
                  authBanner.showSignInAction
                    ? () =>
                        router.replace({
                          pathname: '/(auth)/signin',
                          params: email.trim()
                            ? { pendingEmail: email.trim() }
                            : undefined,
                        } as any)
                    : undefined
                }
              />
            )}

            {/* Sign Up Primary Button */}
            <TouchableOpacity
              style={[
                styles.primaryButton,
                isSubmitting && { opacity: 0.65 },
              ]}
              onPress={handleSignUp}
              disabled={isSubmitting}
              activeOpacity={0.85}>
              <Text style={styles.primaryButtonText}>
                {isSubmitting ? 'Creating account...' : 'Sign Up'}
              </Text>
            </TouchableOpacity>

            {/* Divider */}
            <View style={styles.dividerRow}>
              <View style={styles.dividerLine} />
              <Text style={styles.dividerText}>or continue with</Text>
              <View style={styles.dividerLine} />
            </View>

            {/* Google Button */}
            <TouchableOpacity
              style={[
                styles.googleButton,
                isSubmitting && { opacity: 0.65 },
              ]}
              onPress={handleGoogleSignUp}
              disabled={isSubmitting}
              activeOpacity={0.8}>
              <GoogleLogo size={19} />
              <Text style={styles.googleButtonText}>Sign up with Google</Text>
            </TouchableOpacity>

            {/* Terms */}
            <Text style={styles.termsText}>
              By signing up you agree to the Terms of Clinical Use and Patient Privacy Policy.
            </Text>

            {/* Switch Link */}
            <View style={styles.switchRow}>
              <Text style={styles.switchText}>Already have an account? </Text>
              <TouchableOpacity
                onPress={() => router.push('/(auth)/signin' as any)}>
                <Text style={styles.switchLink}>Sign in</Text>
              </TouchableOpacity>
            </View>
              </>
            )}
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  keyboardView: {
    flex: 1,
    backgroundColor: Colors.paper,
  },
  scrollContainer: {
    flexGrow: 1,
  },
  sheet: {
    flexGrow: 1,
    zIndex: 2,
    backgroundColor: Colors.paper,
    borderTopLeftRadius: Radii.xl,
    borderTopRightRadius: Radii.xl,
    paddingHorizontal: 22,
    paddingTop: 20,
    ...Shadows.modal,
  },
  sheetInner: {
    width: '100%',
    maxWidth: 460,
    alignSelf: 'center',
  },
  fieldGroup: {
    marginBottom: 12,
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
    paddingVertical: 13.5,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 4,
    ...Shadows.subtle,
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
  googleButtonText: {
    fontFamily: Fonts.sansSemiBold,
    fontSize: 14,
    color: Colors.ink900,
  },
  termsText: {
    fontFamily: Fonts.sans,
    fontSize: 11,
    color: Colors.ink400,
    textAlign: 'center',
    lineHeight: 15.5,
    marginTop: 12,
  },
  switchRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 14,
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
  confirmInboxCard: {
    paddingTop: 6,
  },
  confirmIconCircle: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: Colors.terracottaSoft,
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
    marginBottom: 14,
  },
  confirmTitle: {
    fontFamily: Fonts.displayBold,
    fontSize: 22,
    color: Colors.ink900,
    textAlign: 'center',
    marginBottom: 8,
  },
  confirmSubtitle: {
    fontFamily: Fonts.sans,
    fontSize: 13.5,
    lineHeight: 20,
    color: Colors.ink600,
    textAlign: 'center',
    marginBottom: 16,
  },
  confirmEmailText: {
    fontFamily: Fonts.sansSemiBold,
    color: Colors.ink900,
  },
  secondaryButton: {
    marginTop: 10,
    backgroundColor: '#ffffff',
    borderWidth: 1.5,
    borderColor: Colors.borderSubtle,
    borderRadius: Radii.md,
    paddingVertical: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryButtonText: {
    fontFamily: Fonts.sansSemiBold,
    fontSize: 14,
    color: Colors.ink800,
  },
});
