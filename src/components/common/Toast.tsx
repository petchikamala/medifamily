import React, {
  createContext,
  ReactNode,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';
import { Platform, StatusBar, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInUp, FadeOutUp } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Colors, Fonts, Radii, Shadows } from '@/constants/theme';

interface ToastContextType {
  showToast: (message: string) => void;
  toastMessage: string | null;
  registerModalHost: (delta: number) => void;
}

const ToastContext = createContext<ToastContextType>({
  showToast: () => {},
  toastMessage: null,
  registerModalHost: () => {},
});

function ToastBanner({ message, top }: { message: string; top: number }) {
  return (
    <Animated.View
      entering={FadeInUp.duration(200)}
      exiting={FadeOutUp.duration(200)}
      style={[styles.toastContainer, { top }]}
      pointerEvents="none">
      <View style={styles.toastBubble}>
        <Text style={styles.toastText}>{message}</Text>
      </View>
    </Animated.View>
  );
}

function getToastTopOffset(insetTop: number) {
  const androidStatusHeight =
    Platform.OS === 'android' ? (StatusBar.currentHeight ?? 28) : 0;
  return Math.max(insetTop, androidStatusHeight) + 14;
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const insets = useSafeAreaInsets();
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [modalHostCount, setModalHostCount] = useState(0);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  const showToast = useCallback((msg: string) => {
    if (timerRef.current) clearTimeout(timerRef.current);
    setToastMessage(msg);
    timerRef.current = setTimeout(() => {
      setToastMessage(null);
    }, 2400);
  }, []);

  const registerModalHost = useCallback((delta: number) => {
    setModalHostCount(count => Math.max(0, count + delta));
  }, []);

  return (
    <ToastContext.Provider
      value={{ showToast, toastMessage, registerModalHost }}>
      {children}
      {modalHostCount === 0 && toastMessage ? (
        <ToastBanner message={toastMessage} top={getToastTopOffset(insets.top)} />
      ) : null}
    </ToastContext.Provider>
  );
}

/**
 * Mounts toast rendering inside native React Native `<Modal>` windows so toasts
 * appear crisply above the modal scrim instead of dimmed behind it.
 */
export function ModalToastHost({
  active = true,
}: {
  active?: boolean;
  translucentStatusBar?: boolean;
}) {
  const insets = useSafeAreaInsets();
  const { toastMessage, registerModalHost } = useContext(ToastContext);

  useEffect(() => {
    if (!active) return;
    registerModalHost(1);
    return () => {
      registerModalHost(-1);
    };
  }, [active, registerModalHost]);

  if (!active || !toastMessage) return null;

  return <ToastBanner message={toastMessage} top={getToastTopOffset(insets.top)} />;
}

export function useToast() {
  return useContext(ToastContext);
}

const styles = StyleSheet.create({
  toastContainer: {
    position: 'absolute',
    left: 20,
    right: 20,
    alignItems: 'center',
    zIndex: 99999,
    elevation: 30,
  },
  toastBubble: {
    backgroundColor: Colors.ink900,
    paddingHorizontal: 20,
    paddingVertical: 11,
    borderRadius: Radii.full,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.14)',
    ...Shadows.modal,
    maxWidth: '92%',
  },
  toastText: {
    color: '#ffffff',
    fontSize: 13.5,
    fontFamily: Fonts.sansSemiBold,
    textAlign: 'center',
  },
});
