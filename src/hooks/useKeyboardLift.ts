import { useEffect, useRef, useState } from 'react';
import { Animated, Keyboard, LayoutChangeEvent, Platform } from 'react-native';

interface UseKeyboardLiftOptions {
  topSafeOffset?: number;
}

export function getSafeBottomPadding(
  insetBottom: number,
  compact = false
): number {
  const minNavClearance = Platform.OS === 'android' ? 58 : 30;
  const extraPadding = compact ? 12 : 18;
  return Math.max(insetBottom + extraPadding, minNavClearance);
}

/**
 * Animates a bottom-anchored sheet upward when the software keyboard opens
 * (compensating for Android adjustResize if active) and clamps upward travel
 * so the sheet top never slides past the top safe area on compact screens.
 */
export function useKeyboardLift(options: UseKeyboardLiftOptions = {}) {
  const { topSafeOffset = 40 } = options;

  const [keyboardLift] = useState(() => new Animated.Value(0));
  const [isKeyboardOpen, setIsKeyboardOpen] = useState(false);

  const initialHeightRef = useRef(0);
  const currentHeightRef = useRef(0);
  const sheetHeightRef = useRef(0);

  useEffect(() => {
    const showEvent =
      Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvent =
      Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';

    const showSub = Keyboard.addListener(showEvent, e => {
      setIsKeyboardOpen(true);
      const kbHeight = e.endCoordinates?.height ?? 0;
      const duration = Platform.OS === 'ios' ? e.duration || 250 : 210;

      requestAnimationFrame(() => {
        const shrankBy = Math.max(
          0,
          initialHeightRef.current - currentHeightRef.current
        );
        const rawLift = Math.max(0, kbHeight - shrankBy);
        const maxSafeLift =
          sheetHeightRef.current > 0 && currentHeightRef.current > 0
            ? Math.max(
                0,
                currentHeightRef.current - sheetHeightRef.current - topSafeOffset
              )
            : rawLift;
        const clampedLift = Math.min(rawLift, maxSafeLift);

        Animated.timing(keyboardLift, {
          toValue: -clampedLift,
          duration,
          useNativeDriver: true,
        }).start();
      });
    });

    const hideSub = Keyboard.addListener(hideEvent, e => {
      setIsKeyboardOpen(false);
      const duration = Platform.OS === 'ios' ? e.duration || 220 : 180;
      Animated.timing(keyboardLift, {
        toValue: 0,
        duration,
        useNativeDriver: true,
      }).start();
    });

    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, [keyboardLift, topSafeOffset]);

  const handleRootLayout = (e: LayoutChangeEvent) => {
    const h = e.nativeEvent.layout.height;
    currentHeightRef.current = h;
    if (h > initialHeightRef.current) {
      initialHeightRef.current = h;
    }
  };

  const handleSheetLayout = (e: LayoutChangeEvent) => {
    sheetHeightRef.current = e.nativeEvent.layout.height;
  };

  return {
    keyboardLift,
    isKeyboardOpen,
    handleRootLayout,
    handleSheetLayout,
  };
}
