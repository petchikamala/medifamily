import React, { useState, useEffect, useMemo } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Dimensions,
  Animated,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import {
  CloseIcon,
  HistoryIcon,
  SendIcon,
  UserIcon,
  TourArrowIcon,
} from '@/components/common/SvgIcons';
import {
  MeasurableViewRef,
  TourStepId,
  useTour,
} from '@/context/TourContext';
import { Colors, Fonts, Radii, Shadows } from '@/constants/theme';

interface SpotlightRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

interface RootSize {
  width: number;
  height: number;
}

interface AppTourOverlayProps {
  rootRef: React.RefObject<MeasurableViewRef | null>;
}

function getStepIcon(id: TourStepId) {
  switch (id) {
    case 'chat_history':
      return <HistoryIcon size={18} color={Colors.terracotta} />;
    case 'ask_input':
      return <SendIcon size={16} color={Colors.terracotta} />;
    case 'go_to_profile':
    default:
      return <UserIcon size={18} color={Colors.terracotta} />;
  }
}

export function AppTourOverlay({ rootRef }: AppTourOverlayProps) {
  const insets = useSafeAreaInsets();
  const {
    tourActive,
    stepIndex,
    currentStep,
    totalSteps,
    measureVersion,
    nextStep,
    prevStep,
    stopTour,
    getTargetRef,
  } = useTour();

  const initialDims = Dimensions.get('window');
  const [rootSize, setRootSize] = useState<RootSize>({
    width: initialDims.width,
    height: initialDims.height,
  });
  const [spotlightRect, setSpotlightRect] = useState<SpotlightRect | null>(null);
  const arrowPos = useState(
    () => new Animated.ValueXY({ x: initialDims.width / 2 - 16, y: 120 })
  )[0];
  const arrowBounce = useState(() => new Animated.Value(0))[0];

  const isFirst = stepIndex === 0;
  const isLast = stepIndex === totalSteps - 1;

  useEffect(() => {
    if (!tourActive) return;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(arrowBounce, {
          toValue: 1,
          duration: 520,
          useNativeDriver: true,
        }),
        Animated.timing(arrowBounce, {
          toValue: 0,
          duration: 520,
          useNativeDriver: true,
        }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [tourActive, arrowBounce]);

  useEffect(() => {
    if (!tourActive) return;

    let cancelled = false;

    const measureTarget = () => {
      if (cancelled) return;
      const rootNode = rootRef.current;
      const targetNode = getTargetRef(currentStep.id);

      if (
        !rootNode ||
        !targetNode ||
        typeof rootNode.measureInWindow !== 'function' ||
        typeof targetNode.measureInWindow !== 'function'
      ) {
        if (!cancelled) setSpotlightRect(null);
        return;
      }

      rootNode.measureInWindow((rx, ry, rw, rh) => {
        targetNode.measureInWindow((tx, ty, tw, th) => {
          if (cancelled) return;
          if (rw > 0 && rh > 0) {
            setRootSize({ width: rw, height: rh });
          }
          if (
            Number.isFinite(rx) &&
            Number.isFinite(ry) &&
            Number.isFinite(tx) &&
            Number.isFinite(ty) &&
            tw > 0 &&
            th > 0
          ) {
            setSpotlightRect({
              x: tx - rx,
              y: ty - ry,
              width: tw,
              height: th,
            });
          } else {
            setSpotlightRect(null);
          }
        });
      });
    };

    const rafId = requestAnimationFrame(measureTarget);
    const t1 = setTimeout(measureTarget, 100);
    const t2 = setTimeout(measureTarget, 320);

    return () => {
      cancelled = true;
      cancelAnimationFrame(rafId);
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, [tourActive, currentStep.id, measureVersion, rootRef, getTargetRef]);

  const pad = currentStep.padding ?? 6;
  const ringRadius = currentStep.radius ?? 16;

  const paddedRect = useMemo(() => {
    if (!spotlightRect) return null;
    const rx = Math.max(0, spotlightRect.x - pad);
    const ry = Math.max(0, spotlightRect.y - pad);
    return {
      x: rx,
      y: ry,
      width: Math.min(rootSize.width - rx, spotlightRect.width + pad * 2),
      height: Math.min(rootSize.height - ry, spotlightRect.height + pad * 2),
    };
  }, [spotlightRect, pad, rootSize.width, rootSize.height]);

  const targetCenterY = paddedRect
    ? paddedRect.y + paddedRect.height / 2
    : rootSize.height * 0.3;
  const placeBelow = targetCenterY < rootSize.height * 0.5;

  useEffect(() => {
    if (!tourActive || !paddedRect) return;

    const arrowX = Math.max(
      14,
      Math.min(rootSize.width - 46, paddedRect.x + paddedRect.width / 2 - 16)
    );
    const arrowY = placeBelow
      ? paddedRect.y + paddedRect.height + 8
      : Math.max(insets.top + 8, paddedRect.y - 42);

    Animated.spring(arrowPos, {
      toValue: { x: arrowX, y: arrowY },
      useNativeDriver: true,
      damping: 18,
      stiffness: 170,
    }).start();
  }, [
    tourActive,
    paddedRect,
    placeBelow,
    arrowPos,
    rootSize.width,
    insets.top,
  ]);

  if (!tourActive) {
    return null;
  }

  const tooltipPositionStyle = paddedRect
    ? placeBelow
      ? {
          top: Math.min(
            paddedRect.y + paddedRect.height + 48,
            rootSize.height - insets.bottom - 260
          ),
        }
      : {
          bottom: Math.min(
            rootSize.height - insets.top - 220,
            Math.max(insets.bottom + 16, rootSize.height - paddedRect.y + 54)
          ),
        }
    : { top: rootSize.height * 0.25 };

  const bounceTranslateY = arrowBounce.interpolate({
    inputRange: [0, 1],
    outputRange: placeBelow ? [4, -2] : [-4, 4],
  });

  const handleOpenProfileFromTour = async () => {
    await stopTour();
    router.push('/(app)/profile' as any);
  };

  return (
    <View style={styles.overlayRoot} pointerEvents="box-none">
      {/* 4-Panel Spotlight Dimmer */}
      {paddedRect ? (
        <>
          <View
            pointerEvents="auto"
            style={[
              styles.dimBlock,
              { top: 0, left: 0, right: 0, height: paddedRect.y },
            ]}
          />
          <View
            pointerEvents="auto"
            style={[
              styles.dimBlock,
              {
                top: paddedRect.y + paddedRect.height,
                left: 0,
                right: 0,
                bottom: 0,
              },
            ]}
          />
          <View
            pointerEvents="auto"
            style={[
              styles.dimBlock,
              {
                top: paddedRect.y,
                left: 0,
                width: paddedRect.x,
                height: paddedRect.height,
              },
            ]}
          />
          <View
            pointerEvents="auto"
            style={[
              styles.dimBlock,
              {
                top: paddedRect.y,
                left: paddedRect.x + paddedRect.width,
                right: 0,
                height: paddedRect.height,
              },
            ]}
          />

          {/* High-Contrast Double Highlight Ring (visible on both dark headers and white inputs) */}
          <View
            pointerEvents="none"
            style={[
              styles.highlightRingOuter,
              {
                top: paddedRect.y - 3,
                left: paddedRect.x - 3,
                width: paddedRect.width + 6,
                height: paddedRect.height + 6,
                borderRadius: ringRadius + 2,
              },
            ]}
          />
          <View
            pointerEvents="none"
            style={[
              styles.highlightRingInner,
              {
                top: paddedRect.y - 1,
                left: paddedRect.x - 1,
                width: paddedRect.width + 2,
                height: paddedRect.height + 2,
                borderRadius: ringRadius,
              },
            ]}
          />

          {/* Animated Moving Pointer Arrow */}
          <Animated.View
            pointerEvents="none"
            style={[
              styles.movingArrowWrap,
              {
                transform: [
                  { translateX: arrowPos.x },
                  { translateY: arrowPos.y },
                  { translateY: bounceTranslateY },
                  { rotate: placeBelow ? '0deg' : '180deg' },
                ],
              },
            ]}>
            <TourArrowIcon size={32} color={Colors.terracottaVivid} />
          </Animated.View>
        </>
      ) : (
        <View
          pointerEvents="auto"
          style={[
            styles.dimBlock,
            { top: 0, left: 0, right: 0, bottom: 0 },
          ]}
        />
      )}

      {/* Guided Tooltip Card */}
      <View
        pointerEvents="auto"
        style={[styles.tooltipCard, tooltipPositionStyle]}>
        {/* Top Row: Step Counter + Skip */}
        <View style={styles.tooltipTopRow}>
          <View style={styles.stepPill}>
            <Text style={styles.stepPillText}>
              Step {stepIndex + 1} of {totalSteps}
            </Text>
          </View>

          <TouchableOpacity
            style={styles.skipButton}
            onPress={() => stopTour()}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
            <Text style={styles.skipText}>Skip Tour</Text>
            <CloseIcon size={13} color={Colors.ink500} />
          </TouchableOpacity>
        </View>

        {/* Feature Title & Icon */}
        <View style={styles.featureHeader}>
          <View style={styles.iconCircle}>{getStepIcon(currentStep.id)}</View>
          <Text style={styles.featureTitle}>{currentStep.title}</Text>
        </View>

        {/* Description */}
        <Text style={styles.featureDescription}>{currentStep.description}</Text>

        {/* Key Data Points Highlight Pills */}
        <View style={styles.highlightsWrap}>
          {currentStep.highlights.map((item, idx) => (
            <View key={idx} style={styles.highlightChip}>
              <View style={styles.chipDot} />
              <Text style={styles.highlightChipText}>{item}</Text>
            </View>
          ))}
        </View>

        {/* Navigation Controls */}
        <View style={styles.footerWrap}>
          {isLast ? (
            <TouchableOpacity
              style={styles.profileShortcutBtn}
              onPress={handleOpenProfileFromTour}
              activeOpacity={0.8}>
              <Text style={styles.profileShortcutText}>Open My Profile</Text>
            </TouchableOpacity>
          ) : null}

          <View style={styles.actionsRow}>
            {!isFirst ? (
              <TouchableOpacity
                style={styles.backBtn}
                onPress={prevStep}
                activeOpacity={0.8}>
                <Text style={styles.backBtnText}>Back</Text>
              </TouchableOpacity>
            ) : (
              <View style={styles.backSpacer} />
            )}

            <TouchableOpacity
              style={styles.nextBtn}
              onPress={isLast ? () => stopTour() : nextStep}
              activeOpacity={0.85}>
              <Text style={styles.nextBtnText}>
                {isLast ? 'Finish Tour' : 'Next'}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  overlayRoot: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 100,
    elevation: 25,
  },
  dimBlock: {
    position: 'absolute',
    backgroundColor: 'rgba(28, 25, 23, 0.72)',
  },
  highlightRingOuter: {
    position: 'absolute',
    borderWidth: 3,
    borderColor: '#ffffff',
  },
  highlightRingInner: {
    position: 'absolute',
    borderWidth: 2.5,
    borderColor: Colors.terracottaVivid,
    shadowColor: Colors.terracottaVivid,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.9,
    shadowRadius: 8,
    elevation: 10,
  },
  movingArrowWrap: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: 32,
    height: 32,
    zIndex: 120,
    elevation: 30,
  },
  tooltipCard: {
    position: 'absolute',
    left: 16,
    right: 16,
    backgroundColor: Colors.paper,
    borderRadius: Radii.xl,
    borderWidth: 1.5,
    borderColor: '#fed7aa',
    padding: 16,
    ...Shadows.modal,
  },
  tooltipTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  stepPill: {
    backgroundColor: Colors.terracottaSoft,
    borderWidth: 1,
    borderColor: '#fed7aa',
    borderRadius: Radii.full,
    paddingHorizontal: 10,
    paddingVertical: 3,
  },
  stepPillText: {
    fontFamily: Fonts.sansBold,
    fontSize: 11,
    color: Colors.terracotta,
  },
  skipButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  skipText: {
    fontFamily: Fonts.sansSemiBold,
    fontSize: 12,
    color: Colors.ink500,
  },
  featureHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 6,
  },
  iconCircle: {
    width: 34,
    height: 34,
    borderRadius: 11,
    backgroundColor: Colors.terracottaSoft,
    borderWidth: 1,
    borderColor: '#fed7aa',
    alignItems: 'center',
    justifyContent: 'center',
  },
  featureTitle: {
    flex: 1,
    fontFamily: Fonts.serifBold,
    fontSize: 16.5,
    color: Colors.ink900,
  },
  featureDescription: {
    fontFamily: Fonts.sans,
    fontSize: 13,
    color: Colors.ink600,
    lineHeight: 18.5,
    marginBottom: 10,
  },
  highlightsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: 12,
  },
  highlightChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: Colors.sand50,
    borderWidth: 1,
    borderColor: Colors.borderSubtle,
    borderRadius: Radii.full,
    paddingHorizontal: 9,
    paddingVertical: 4,
  },
  chipDot: {
    width: 5,
    height: 5,
    borderRadius: 2.5,
    backgroundColor: Colors.terracotta,
  },
  highlightChipText: {
    fontFamily: Fonts.sansSemiBold,
    fontSize: 11,
    color: Colors.ink800,
  },
  footerWrap: {
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: Colors.borderLight,
    gap: 8,
  },
  actionsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  backSpacer: {
    flex: 1,
  },
  backBtn: {
    backgroundColor: Colors.sand100,
    borderWidth: 1,
    borderColor: Colors.borderSubtle,
    borderRadius: Radii.md,
    paddingHorizontal: 14,
    paddingVertical: 9,
  },
  backBtnText: {
    fontFamily: Fonts.sansSemiBold,
    fontSize: 12.5,
    color: Colors.ink800,
  },
  profileShortcutBtn: {
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.terracottaSoft,
    borderWidth: 1,
    borderColor: '#fed7aa',
    borderRadius: Radii.md,
    paddingHorizontal: 14,
    paddingVertical: 9,
  },
  profileShortcutText: {
    fontFamily: Fonts.sansBold,
    fontSize: 12.5,
    color: Colors.terracotta,
  },
  nextBtn: {
    backgroundColor: Colors.terracotta,
    borderRadius: Radii.md,
    paddingHorizontal: 16,
    paddingVertical: 9,
    ...Shadows.subtle,
  },
  nextBtnText: {
    fontFamily: Fonts.sansBold,
    fontSize: 12.5,
    color: '#ffffff',
  },
});
