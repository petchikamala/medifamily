import { AuthHeader } from '@/components/auth/AuthHeader';
import {
  GoogleLogo,
  LockIcon,
  MailIcon,
} from '@/components/common/SvgIcons';
import { useToast } from '@/components/common/Toast';
import { Colors, Fonts, Radii, Shadows } from '@/constants/theme';
import { useAuth } from '@/context/AuthContext';
import {
  getSafeBottomPadding,
  useKeyboardLift,
} from '@/hooks/useKeyboardLift';
import { validateEmail, validatePassword } from '@/utils/authValidation';
import { router } from 'expo-router';
import React, { useRef, useState } from 'react';
import {
  Animated,
  Keyboard,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  TouchableWithoutFeedback,
  useWindowDimensions,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export default function SignInScreen() {
  const insets = useSafeAreaInsets();
  const { height: windowHeight } = useWindowDimensions();
  const { signIn } = useAuth();
  const { showToast } = useToast();

  const passwordInputRef = useRef<React.ElementRef<typeof TextInput>>(null);
  const sheetScrollRef = useRef<React.ElementRef<typeof ScrollView>>(null);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [emailError, setEmailError] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [emailTouched, setEmailTouched] = useState(false);
  const [passwordTouched, setPasswordTouched] = useState(false);

  const isSmallScreen = windowHeight < 700;
  const { keyboardLift, isKeyboardOpen, handleRootLayout, handleSheetLayout } =
    useKeyboardLift({ topSafeOffset: insets.top + 8 });

  const baseBottomPadding = getSafeBottomPadding(insets.bottom, isSmallScreen);
  const sheetMaxHeight = windowHeight - insets.top - 8;

  const handleSignIn = async () => {
    const cleanEmail = email.trim();
    const nextEmailErr = validateEmail(cleanEmail);
    const nextPasswordErr = validatePassword(password);

    setEmailTouched(true);
    setPasswordTouched(true);
    setEmailError(nextEmailErr);
    setPasswordError(nextPasswordErr);

    if (nextEmailErr || nextPasswordErr) {
      return;
    }

    Keyboard.dismiss();
    await signIn(cleanEmail);
    showToast(`Welcome back, ${cleanEmail.split('@')[0]}!`);
    router.replace('/');
  };

  const handleGoogleSignIn = async () => {
    Keyboard.dismiss();
    showToast('Please enter your email and password above to sign in');
  };

  return (
    <View style={styles.screen} onLayout={handleRootLayout}>
      {/* Hero Header fills upper space cleanly above the bottom sheet */}
      <TouchableWithoutFeedback onPress={Keyboard.dismiss} accessible={false}>
        <View style={styles.heroWrap}>
          <AuthHeader
            title="Welcome back"
            subtitle="Sign in to access AI health chats and records for your family."
            compact={isSmallScreen}
            fillAvailable
          />
        </View>
      </TouchableWithoutFeedback>

      {/* Bottom Sheet: hugs form content at bottom, slides up smoothly on keyboard */}
      <Animated.View
        onLayout={handleSheetLayout}
        style={[
          styles.sheet,
          {
            maxHeight: sheetMaxHeight,
            transform: [{ translateY: keyboardLift }],
          },
        ]}>
        <ScrollView
          ref={sheetScrollRef}
          scrollEnabled={isKeyboardOpen || isSmallScreen}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          bounces={false}
          contentContainerStyle={[
            styles.sheetContent,
            isSmallScreen && styles.sheetContentCompact,
            { paddingBottom: baseBottomPadding },
          ]}>
          <View style={styles.sheetInner}>
            {/* Email Field */}
            <View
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
                  onBlur={() => {
                    setEmailTouched(true);
                    setEmailError(validateEmail(email));
                  }}
                  onSubmitEditing={() => passwordInputRef.current?.focus()}
                  onChangeText={t => {
                    setEmail(t);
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
                    if (isSmallScreen) {
                      setTimeout(() => {
                        sheetScrollRef.current?.scrollTo({
                          y: 44,
                          animated: true,
                        });
                      }, 120);
                    }
                  }}
                  onBlur={() => {
                    setPasswordTouched(true);
                    setPasswordError(validatePassword(password));
                  }}
                  onSubmitEditing={handleSignIn}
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

            {/* Sign In Primary Button */}
            <TouchableOpacity
              style={[
                styles.primaryButton,
                isSmallScreen && styles.primaryButtonCompact,
              ]}
              onPress={handleSignIn}
              activeOpacity={0.85}>
              <Text style={styles.primaryButtonText}>Sign In</Text>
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
              ]}
              onPress={handleGoogleSignIn}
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
        </ScrollView>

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
    ...Shadows.modal,
  },
  sheetContent: {
    paddingHorizontal: 22,
    paddingTop: 22,
  },
  sheetContentCompact: {
    paddingHorizontal: 18,
    paddingTop: 18,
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
