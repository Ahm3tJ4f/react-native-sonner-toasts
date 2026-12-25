import { memo, useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  Platform,
  Pressable,
  StyleSheet,
  type LayoutChangeEvent,
} from 'react-native';
import { ToastSwipeHandler } from './gestures';
import type { computeTarget } from './stack';
import { toastStore } from './store';
import type { Theme } from './theme';
import { ToastContent } from './toast-content';
import type { SwipeDirection, ToastPosition, ToastState } from './types';

const ANIMATION_DURATION = 400;
const EASE = Easing.bezier(0.25, 0.1, 0.25, 1);

// react-native-web 0.21 does not have this hook.
const useAnimatedValue = (initialValue: number) =>
  useState(() => new Animated.Value(initialValue))[0];

const animateTo = (
  value: Animated.Value,
  toValue: number,
  useNativeDriver = true
) =>
  Animated.timing(value, {
    toValue,
    duration: ANIMATION_DURATION,
    easing: EASE,
    useNativeDriver,
  });

type ToastItemProps = {
  toast: ToastState;
  target: ReturnType<typeof computeTarget>;
  toasterCloseButton: boolean;
  visibleToasts: number;
  position: ToastPosition;
  theme: Theme;
  swipeDirection: SwipeDirection;
};

function ToastItemView({
  toast,
  target,
  toasterCloseButton,
  visibleToasts,
  position,
  theme,
  swipeDirection,
}: ToastItemProps) {
  const isVisible = target.liveIndex < visibleToasts;

  const isPromiseLoading = toast.promiseData !== undefined;

  const direction = position === 'top' ? 1 : -1;

  const translateY = useAnimatedValue(direction * target.offset);
  const height = useAnimatedValue(target.height);
  const opacity = useAnimatedValue(target.opacity);
  const scale = useAnimatedValue(target.scale);
  const enteringOpacity = useAnimatedValue(0);
  const enteringOffset = useAnimatedValue(-direction * target.height);
  const cullOpacity = useAnimatedValue(isVisible ? 1 : 0);
  const hasEntered = useRef(false);

  const onToastLayout = (event: LayoutChangeEvent) => {
    const measuredHeight = event.nativeEvent.layout.height;

    if (target.liveIndex === 0) {
      toastStore.setToastHeight(toast.id, measuredHeight);
    }

    if (hasEntered.current) return;
    hasEntered.current = true;

    enteringOffset.setValue(-direction * measuredHeight);

    Animated.parallel([
      animateTo(enteringOffset, 0),
      animateTo(enteringOpacity, 1),
    ]).start();
  };

  useEffect(() => {
    animateTo(cullOpacity, isVisible ? 1 : 0).start();
  }, [cullOpacity, isVisible]);

  useEffect(() => {
    if (toast.removed) {
      animateTo(enteringOpacity, 0).start();
    }
  }, [enteringOpacity, toast.removed]);

  useEffect(() => {
    if (toast.removed) {
      animateTo(enteringOffset, -direction * target.height).start();
    }
  }, [direction, enteringOffset, toast.removed, target.height]);

  useEffect(() => {
    animateTo(translateY, direction * target.offset).start();
  }, [direction, target.offset, translateY]);

  useEffect(() => {
    animateTo(opacity, target.opacity).start();
  }, [opacity, target.opacity]);

  useEffect(() => {
    animateTo(scale, target.scale).start();
  }, [scale, target.scale]);

  useEffect(() => {
    animateTo(height, target.height, false).start();
  }, [height, target.height]);

  const isFront = target.liveIndex === 0;
  const dismissible = toast.dismissible !== false;

  // The animated values never change, so these styles are built once.
  // New style objects would make Animated re-attach its native nodes.
  const animatedStyles = useMemo(
    () => ({
      wrapper: { height },
      toastOpacity: { opacity: enteringOpacity },
      toastTransform: {
        transform: [{ scale }, { translateY: enteringOffset }],
      },
      content: { opacity },
      positioner: {
        opacity: cullOpacity,
        transform: [{ translateY }],
      },
    }),
    [
      height,
      enteringOpacity,
      scale,
      enteringOffset,
      opacity,
      cullOpacity,
      translateY,
    ]
  );

  const positionerStyle =
    position === 'top' ? styles.positionerTop : styles.positionerBottom;

  return (
    <Animated.View
      style={[
        positionerStyle,
        toast.styles?.toastContainer,
        animatedStyles.positioner,
      ]}
      pointerEvents={isVisible ? 'auto' : 'none'}
    >
      <ToastSwipeHandler
        enabled={dismissible && !isPromiseLoading}
        direction={swipeDirection}
        onDismiss={() => {
          toastStore.dismissToast(toast.id);
          toastStore.setActiveGestureToastId(null);
        }}
        onBegin={() => {
          toastStore.pauseTimer(toast.id);
          toastStore.setActiveGestureToastId(toast.id);
        }}
        onFinalize={() => {
          toastStore.resumeTimer(toast.id);
        }}
        onCancel={() => {
          toastStore.setActiveGestureToastId(null);
        }}
      >
        <Pressable
          onPress={() => {
            toastStore.toggleExpand();
          }}
        >
          <Animated.View style={isFront ? undefined : animatedStyles.wrapper}>
            <Animated.View
              style={[
                isFront ? null : StyleSheet.absoluteFill,
                animatedStyles.toastOpacity,
              ]}
            >
              <Animated.View
                onLayout={onToastLayout}
                style={[
                  styles.toast,
                  theme.toast,
                  !toast.jsx && theme.border,
                  toast.styles?.toast,
                  isFront ? null : StyleSheet.absoluteFill,
                  animatedStyles.toastTransform,
                ]}
              >
                <Animated.View
                  style={[
                    !toast.jsx && styles.toastContent,
                    toast.styles?.toastContent,
                    !toast.jsx && !toast.description && styles.centeredContent,
                    animatedStyles.content,
                  ]}
                >
                  {toast.jsx || (
                    <ToastContent
                      toast={toast}
                      toasterCloseButton={toasterCloseButton}
                      theme={theme}
                    />
                  )}
                </Animated.View>
              </Animated.View>
            </Animated.View>
          </Animated.View>
        </Pressable>
      </ToastSwipeHandler>
    </Animated.View>
  );
}

export const ToastItem = memo(
  ToastItemView,
  (prev, next) =>
    prev.toast === next.toast &&
    prev.target.offset === next.target.offset &&
    prev.target.height === next.target.height &&
    prev.target.opacity === next.target.opacity &&
    prev.target.scale === next.target.scale &&
    prev.target.liveIndex === next.target.liveIndex &&
    prev.toasterCloseButton === next.toasterCloseButton &&
    prev.visibleToasts === next.visibleToasts &&
    prev.position === next.position &&
    prev.theme === next.theme &&
    prev.swipeDirection === next.swipeDirection
);

const styles = StyleSheet.create({
  positionerTop: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
  },
  positionerBottom: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
  },
  toast: {
    borderRadius: 8,
    boxShadow: '0 4px 12px rgba(0,0,0,0.1)',
    shadowColor: Platform.select({
      ios: 'rgba(0,0,0,0.1)',
      android: 'rgba(0,0,0,0.25)',
    }),
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 1,
    shadowRadius: 12,
    elevation: 4,
  },
  toastContent: {
    flexDirection: 'row',
    padding: 16,
    gap: 6,
  },
  centeredContent: {
    alignItems: 'center',
  },
});
