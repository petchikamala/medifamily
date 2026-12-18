import {
  BellAlertIcon,
  CloseIcon,
  SosShieldIcon,
} from '@/components/common/SvgIcons';
import { Colors, Fonts, Radii, Shadows } from '@/constants/theme';
import { ComponentRef, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  GestureResponderEvent,
  NativeScrollEvent,
  NativeSyntheticEvent,
  PanResponder,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  TouchableWithoutFeedback,
  useWindowDimensions,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

interface SosHowItWorksModalProps {
  visible: boolean;
  onClose: () => void;
}

const USE_CASES = [
  {
    step: '1',
    title: 'Select Family Contacts',
    desc: 'Alert one specific family member or all added contacts when someone experiences sudden chest pain, dizziness, a fall, or urgent distress.',
  },
  {
    step: '2',
    title: '3-Second Safety Countdown',
    desc: 'Gives you 3 seconds to cancel accidental taps, or tap Send Now to dispatch the emergency alert immediately.',
  },
  {
    step: '3',
    title: 'Push Notification',
    desc: 'Automatically shares your name, blood group, existing health conditions, and custom note so your family knows what happened right away.',
  },
  {
    step: '4',
    title: 'One-Tap Direct Call & Widget',
    desc: 'Call your family contact or Emergency 108 directly from the SOS sheet, or launch SOS in one tap from your phone home screen widget.',
  },
];

const TRACK_VERTICAL_PADDING = 10;

/**
 * Centered popup dialog explaining Emergency SOS use cases with
 * tap-outside, close-button, and swipe-down dismissal plus an interactive scrollbar.
 */
export function SosHowItWorksModal({
  visible,
  onClose,
}: SosHowItWorksModalProps) {
  if (!visible) return null;

  return <HowItWorksContent key="sos_how_it_works_open" onClose={onClose} />;
}

function HowItWorksContent({ onClose }: { onClose: () => void }) {
  const { height: windowHeight } = useWindowDimensions();
  const insets = useSafeAreaInsets();

  const scrollViewRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const currentScrollYRef = useRef(0);
  const isDraggingThumbRef = useRef(false);
  const dragStartRef = useRef({ pageY: 0, scrollY: 0 });

  const [scrollMetrics, setScrollMetrics] = useState({
    viewportHeight: 0,
    contentHeight: 0,
    railHeight: 0,
  });

  const [scrollYAnim] = useState(() => new Animated.Value(0));
  const [translateY] = useState(() => new Animated.Value(0));
  const [opacityAnim] = useState(() => new Animated.Value(0));
  const [scrimOpacity] = useState(() => new Animated.Value(0));

  useEffect(() => {
    Animated.parallel([
      Animated.timing(opacityAnim, {
        toValue: 1,
        duration: 180,
        useNativeDriver: true,
      }),
      Animated.timing(scrimOpacity, {
        toValue: 1,
        duration: 180,
        useNativeDriver: true,
      }),
    ]).start();
  }, [opacityAnim, scrimOpacity]);

  const animateDismiss = useCallback(() => {
    Animated.parallel([
      Animated.timing(opacityAnim, {
        toValue: 0,
        duration: 140,
        useNativeDriver: true,
      }),
      Animated.timing(scrimOpacity, {
        toValue: 0,
        duration: 140,
        useNativeDriver: true,
      }),
    ]).start(() => {
      onClose();
    });
  }, [onClose, opacityAnim, scrimOpacity]);

  const headerPanResponder = useMemo(() => {
    const handleRelease = (dy: number, vy: number) => {
      if (dy > 55 || vy > 0.45) {
        animateDismiss();
      } else {
        Animated.parallel([
          Animated.spring(translateY, {
            toValue: 0,
            useNativeDriver: true,
            bounciness: 5,
          }),
          Animated.timing(scrimOpacity, {
            toValue: 1,
            duration: 140,
            useNativeDriver: true,
          }),
        ]).start();
      }
    };

    return PanResponder.create({
      onStartShouldSetPanResponder: () => false,
      onMoveShouldSetPanResponder: (_, gestureState) =>
        gestureState.dy > 6 &&
        Math.abs(gestureState.dy) > Math.abs(gestureState.dx) * 1.1,
      onPanResponderMove: (_, gestureState) => {
        if (gestureState.dy > 0) {
          translateY.setValue(gestureState.dy);
        }
      },
      onPanResponderRelease: (_, gestureState) =>
        handleRelease(gestureState.dy, gestureState.vy),
      onPanResponderTerminate: (_, gestureState) =>
        handleRelease(gestureState.dy, gestureState.vy),
    });
  }, [animateDismiss, scrimOpacity, translateY]);

  // Center popup cleanly inside safe bounds (clear of status bar and Android navigation bar)
  const topInset = Math.max(insets.top, 20);
  const bottomInset =
    Platform.OS === 'android'
      ? Math.max(insets.bottom, 58)
      : Math.max(insets.bottom, 22);
  const availableHeight = Math.max(360, windowHeight - topInset - bottomInset - 12);
  const maxPopupHeight = Math.min(680, availableHeight, Math.round(windowHeight * 0.84));

  const trackHeight =
    scrollMetrics.railHeight > 0
      ? scrollMetrics.railHeight
      : Math.max(0, scrollMetrics.viewportHeight - TRACK_VERTICAL_PADDING * 2);
  const maxScroll = Math.max(
    0,
    scrollMetrics.contentHeight - scrollMetrics.viewportHeight
  );
  const hasOverflow = maxScroll > 4 && trackHeight > 36;
  const thumbHeight = hasOverflow
    ? Math.max(
        44,
        Math.min(
          76,
          trackHeight - 24,
          Math.round(
            (scrollMetrics.viewportHeight / scrollMetrics.contentHeight) *
              trackHeight *
              0.55
          )
        )
      )
    : 0;
  const maxThumbTravel = Math.max(1, trackHeight - thumbHeight);

  const thumbTranslateY =
    hasOverflow && maxScroll > 0
      ? scrollYAnim.interpolate({
          inputRange: [0, maxScroll],
          outputRange: [0, maxThumbTravel],
          extrapolate: 'clamp',
        })
      : 0;

  const handleScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    if (isDraggingThumbRef.current) return;
    const y = e.nativeEvent.contentOffset.y;
    currentScrollYRef.current = y;
    scrollYAnim.setValue(y);
  };

  const scrollToY = (nextY: number) => {
    const clampedY = Math.max(0, Math.min(maxScroll, nextY));
    currentScrollYRef.current = clampedY;
    scrollYAnim.setValue(clampedY);
    scrollViewRef.current?.scrollTo({ y: clampedY, animated: false });
  };

  const handleTrackGrant = (e: GestureResponderEvent) => {
    if (!hasOverflow || maxScroll <= 0) return;
    isDraggingThumbRef.current = true;
    const { locationY, pageY } = e.nativeEvent;
    const railY = locationY - TRACK_VERTICAL_PADDING;
    const currentThumbTop =
      (currentScrollYRef.current / maxScroll) * maxThumbTravel;
    const thumbCenterY = currentThumbTop + thumbHeight / 2;

    if (Math.abs(railY - thumbCenterY) <= thumbHeight * 0.65) {
      dragStartRef.current = { pageY, scrollY: currentScrollYRef.current };
      return;
    }

    const desiredThumbTop = Math.max(
      0,
      Math.min(maxThumbTravel, railY - thumbHeight / 2)
    );
    const targetScrollY = (desiredThumbTop / maxThumbTravel) * maxScroll;
    dragStartRef.current = { pageY, scrollY: targetScrollY };
    scrollToY(targetScrollY);
  };

  const handleTrackMove = (e: GestureResponderEvent) => {
    if (!hasOverflow || maxScroll <= 0) return;
    const deltaPageY = e.nativeEvent.pageY - dragStartRef.current.pageY;
    const deltaScroll = (deltaPageY / maxThumbTravel) * maxScroll;
    scrollToY(dragStartRef.current.scrollY + deltaScroll);
  };

  const handleTrackEnd = () => {
    isDraggingThumbRef.current = false;
  };

  return (
    <View
      style={[
        styles.layer,
        {
          paddingTop: topInset,
          paddingBottom: bottomInset,
        },
      ]}>
      <TouchableWithoutFeedback onPress={animateDismiss}>
        <Animated.View style={[styles.scrim, { opacity: scrimOpacity }]} />
      </TouchableWithoutFeedback>

      <Animated.View
        style={[
          styles.popup,
          {
            maxHeight: maxPopupHeight,
            opacity: opacityAnim,
            transform: [{ translateY }],
          },
        ]}>
        {/* Header */}
        <View style={styles.header} {...headerPanResponder.panHandlers}>
          <View style={styles.headerLeft}>
            <View style={styles.iconTile}>
              <SosShieldIcon size={18} color="#ffffff" />
            </View>
            <View style={styles.headerTextWrap}>
              <Text style={styles.title} numberOfLines={1}>
                How SOS Works
              </Text>
              <Text style={styles.subtitle} numberOfLines={1}>
                Emergency alert guide
              </Text>
            </View>
          </View>
          <TouchableOpacity
            style={styles.closeBtn}
            onPress={animateDismiss}
            accessibilityRole="button"
            accessibilityLabel="Close how it works popup">
            <CloseIcon size={16} color={Colors.ink800} />
          </TouchableOpacity>
        </View>

        {/* Scrollable Content + Interactive Custom Scrollbar */}
        <View style={styles.scrollBodyRow}>
          <ScrollView
            ref={scrollViewRef}
            style={styles.scroll}
            contentContainerStyle={[
              styles.scrollContent,
              { paddingRight: hasOverflow ? 4 : 16 },
            ]}
            scrollEnabled
            keyboardShouldPersistTaps="handled"
            overScrollMode="always"
            onLayout={e => {
              const h = e.nativeEvent.layout.height;
              setScrollMetrics(prev =>
                Math.abs(prev.viewportHeight - h) < 1
                  ? prev
                  : { ...prev, viewportHeight: h }
              );
            }}
            onContentSizeChange={(_w, h) => {
              setScrollMetrics(prev =>
                Math.abs(prev.contentHeight - h) < 1
                  ? prev
                  : { ...prev, contentHeight: h }
              );
            }}
            onScroll={handleScroll}
            scrollEventThrottle={16}
            showsVerticalScrollIndicator={false}>
            {USE_CASES.map(item => (
              <View key={item.step} style={styles.stepCard}>
                <View style={styles.stepBadge}>
                  <Text style={styles.stepBadgeText}>{item.step}</Text>
                </View>
                <View style={styles.stepBody}>
                  <Text style={styles.stepTitle}>{item.title}</Text>
                  <Text style={styles.stepDesc}>{item.desc}</Text>
                </View>
              </View>
            ))}

            <View style={styles.tipBanner}>
              <BellAlertIcon size={15} color={Colors.terracotta} />
              <Text style={styles.tipText}>
                Keep family phone numbers updated in Family Members for fastest two-way emergency response.
              </Text>
            </View>
          </ScrollView>

          {/* Always-Visible Interactive Draggable Scrollbar (inset from screen edge) */}
          {hasOverflow && (
            <View
              style={styles.scrollbarTrackHit}
              onStartShouldSetResponder={() => true}
              onStartShouldSetResponderCapture={() => true}
              onMoveShouldSetResponder={() => true}
              onMoveShouldSetResponderCapture={() => true}
              onResponderTerminationRequest={() => false}
              onResponderGrant={handleTrackGrant}
              onResponderMove={handleTrackMove}
              onResponderRelease={handleTrackEnd}
              onResponderTerminate={handleTrackEnd}>
              <View
                pointerEvents="none"
                style={styles.scrollbarRail}
                onLayout={e => {
                  const h = e.nativeEvent.layout.height;
                  setScrollMetrics(prev =>
                    Math.abs(prev.railHeight - h) < 1
                      ? prev
                      : { ...prev, railHeight: h }
                  );
                }}>
                <Animated.View
                  style={[
                    styles.scrollbarThumb,
                    {
                      height: thumbHeight,
                      transform: [{ translateY: thumbTranslateY }],
                    },
                  ]}
                />
              </View>
            </View>
          )}
        </View>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  layer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 50,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 10,
  },
  scrim: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(28, 25, 23, 0.56)',
  },
  popup: {
    width: '100%',
    maxWidth: 480,
    backgroundColor: '#f7f3ed',
    borderRadius: Radii.xl,
    borderWidth: 1,
    borderColor: Colors.borderLight,
    overflow: 'hidden',
    ...Shadows.modal,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    backgroundColor: Colors.paper,
    paddingHorizontal: 18,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderLight,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  iconTile: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: Colors.terracotta,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTextWrap: {
    flex: 1,
  },
  title: {
    fontFamily: Fonts.serifBold,
    fontSize: 17.5,
    color: Colors.ink900,
  },
  subtitle: {
    fontFamily: Fonts.sans,
    fontSize: 12,
    color: Colors.ink500,
    marginTop: 1,
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: Colors.sand100,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollBodyRow: {
    flexDirection: 'row',
    flexGrow: 0,
    flexShrink: 1,
  },
  scroll: {
    flex: 1,
    flexGrow: 1,
    flexShrink: 1,
  },
  scrollContent: {
    paddingLeft: 16,
    paddingTop: 14,
    paddingBottom: 16,
    gap: 10,
  },
  scrollbarTrackHit: {
    width: 38,
    paddingVertical: TRACK_VERTICAL_PADDING,
    paddingLeft: 10,
    paddingRight: 10,
    alignItems: 'center',
    justifyContent: 'flex-start',
  },
  scrollbarRail: {
    flex: 1,
    width: 9,
    borderRadius: 4.5,
    backgroundColor: Colors.sand200,
    overflow: 'hidden',
  },
  scrollbarThumb: {
    width: 9,
    borderRadius: 4.5,
    backgroundColor: Colors.terracotta,
  },
  stepCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    backgroundColor: Colors.paper,
    borderWidth: 1,
    borderColor: Colors.borderLight,
    borderRadius: Radii.md,
    padding: 11,
  },
  stepBadge: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: Colors.terracottaSoft,
    borderWidth: 1,
    borderColor: '#fed7aa',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
  },
  stepBadgeText: {
    fontFamily: Fonts.sansBold,
    fontSize: 11.5,
    color: Colors.terracotta,
  },
  stepBody: {
    flex: 1,
  },
  stepTitle: {
    fontFamily: Fonts.sansBold,
    fontSize: 13,
    color: Colors.ink900,
    marginBottom: 2,
  },
  stepDesc: {
    fontFamily: Fonts.sans,
    fontSize: 12,
    color: Colors.ink600,
    lineHeight: 17,
  },
  tipBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: Colors.terracottaSoft,
    borderWidth: 1,
    borderColor: '#fed7aa',
    borderRadius: Radii.md,
    padding: 10,
    marginTop: 2,
  },
  tipText: {
    flex: 1,
    fontFamily: Fonts.sansMedium,
    fontSize: 11.5,
    color: Colors.terracottaDark,
    lineHeight: 16,
  },
});
