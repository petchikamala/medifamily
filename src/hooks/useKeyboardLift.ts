import { useCallback, useEffect, useRef, useState } from 'react';
import { Animated, Keyboard, LayoutChangeEvent, Platform } from 'react-native';

interface UseKeyboardLiftOptions {
  topSafeOffset?: number;
}

export function getSafeBottomPadding(
  insetBottom: number,
  compact = false
): number {
  const extraPadding = compact ? 8 : 12;
  return Math.max(insetBottom + extraPadding, 18);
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
  const activeKbHeightRef = useRef(0);

  const applyLift = useCallback(
    (kbHeight: number, duration: number) => {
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
    },
    [keyboardLift, topSafeOffset]
  );

  useEffect(() => {
    const showEvent =
      Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvent =
      Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';

    const showSub = Keyboard.addListener(showEvent, e => {
      setIsKeyboardOpen(true);
      const kbHeight = e.endCoordinates?.height ?? 0;
      activeKbHeightRef.current = kbHeight;
      const duration = Platform.OS === 'ios' ? e.duration || 250 : 210;

      requestAnimationFrame(() => {
        applyLift(kbHeight, duration);
      });
    });

    const hideSub = Keyboard.addListener(hideEvent, e => {
      setIsKeyboardOpen(false);
      activeKbHeightRef.current = 0;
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
  }, [applyLift, keyboardLift]);

  const handleRootLayout = (e: LayoutChangeEvent) => {
    const h = e.nativeEvent.layout.height;
    currentHeightRef.current = h;
    if (h > initialHeightRef.current) {
      initialHeightRef.current = h;
    }
    if (activeKbHeightRef.current > 0) {
      applyLift(activeKbHeightRef.current, 120);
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
