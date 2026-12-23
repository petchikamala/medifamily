import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Dimensions,
  Keyboard,
  LayoutChangeEvent,
  Platform,
  ScrollView,
} from 'react-native';

interface FieldLayout {
  y: number;
  height: number;
}

interface UseAuthKeyboardScrollOptions {
  insetTop: number;
  insetBottom: number;
  windowHeight: number;
  compact?: boolean;
}

/**
 * Coordinates ScrollView padding and auto-scrolling on auth screens so tapped
 * TextInputs always remain cleanly above the keyboard and below the safe top
 * without double-lifting on Android adjustResize or leaving excess bottom gaps.
 */
export function useAuthKeyboardScroll<TField extends string>(
  initialFields: Record<TField, FieldLayout>,
  options: UseAuthKeyboardScrollOptions
) {
  const { insetTop, insetBottom, windowHeight, compact = false } = options;

  const scrollViewRef = useRef<React.ElementRef<typeof ScrollView>>(null);
  const initialHeightRef = useRef(0);
  const currentHeightRef = useRef(0);
  const sheetTopRef = useRef(0);
  const fieldLayoutsRef = useRef<Record<string, FieldLayout>>({ ...initialFields });
  const focusedFieldRef = useRef<TField | null>(null);
  const lastKbMetricsRef = useRef<{ height: number; screenY: number } | null>(
    null
  );

  const [keyboardPadding, setKeyboardPadding] = useState(0);
  const [isKeyboardOpen, setIsKeyboardOpen] = useState(false);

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
            insetBottom,
            Math.min(windowBottomGap, 72)
          );
        } else if (kbScreenY <= 0) {
          missingNavGap = insetBottom;
        }
      }

      return baseLift + missingNavGap;
    },
    [insetBottom]
  );

  const scrollFieldIntoView = useCallback(
    (field: TField, kbPad: number, marginBelow = 36) => {
      const rootH = currentHeightRef.current || windowHeight;
      const visibleBottom = rootH - kbPad;
      const layout = fieldLayoutsRef.current[field];
      if (!layout) return;

      const fieldTop = sheetTopRef.current + layout.y;
      const fieldBottom = fieldTop + layout.height;

      const minScrollToClearKb = Math.max(
        0,
        fieldBottom + marginBelow - visibleBottom
      );
      const maxScrollKeepTopVisible = Math.max(0, fieldTop - (insetTop + 16));
      const targetY = Math.min(minScrollToClearKb, maxScrollKeepTopVisible);

      scrollViewRef.current?.scrollTo({
        y: targetY,
        animated: true,
      });
    },
    [insetTop, windowHeight]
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
            scrollFieldIntoView(activeField, nextPad);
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
  }, [computeKeyboardPadding, scrollFieldIntoView]);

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
          scrollFieldIntoView(activeField, nextPad);
        });
      }
    }
  };

  const handleSheetLayout = (e: LayoutChangeEvent) => {
    sheetTopRef.current = e.nativeEvent.layout.y;
  };

  const registerFieldLayout = (field: TField) => (e: LayoutChangeEvent) => {
    fieldLayoutsRef.current[field] = {
      y: e.nativeEvent.layout.y,
      height: e.nativeEvent.layout.height,
    };
  };

  const handleFieldFocus = (field: TField, marginBelow = 36) => {
    focusedFieldRef.current = field;
    scrollFieldIntoView(field, keyboardPadding, marginBelow);
  };

  const baseBottomPadding = Math.max(
    insetBottom + (compact ? 8 : 12),
    18
  );
  const sheetBottomPadding = isKeyboardOpen
    ? keyboardPadding > 0
      ? keyboardPadding + 12
      : 16
    : baseBottomPadding;

  return {
    scrollViewRef,
    isKeyboardOpen,
    sheetBottomPadding,
    handleRootLayout,
    handleSheetLayout,
    registerFieldLayout,
    handleFieldFocus,
  };
}
