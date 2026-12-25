import {
  memo,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from 'react';
import {
  ActivityIndicator,
  Animated,
  Easing,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  useColorScheme,
  View,
  type LayoutChangeEvent,
} from 'react-native';
import {
  toastStore,
  type ToastState,
  type PromiseInput,
  type PromiseToastMessage,
  type PromiseToastDescription,
  type PromiseToastOptions,
  type ExtendedPromiseToastMessage,
  type PromiseToastResult,
  toast as toastApi,
} from './store';
import { ToastSwipeHandler } from './gestures';
import { useInsets } from './insets';
import type { SwipeDirection } from './gestures';
import type { ToasterProps, ToastPosition, ToastTheme } from './types';

const STACK_SCALE_STEP = 0.05;
const ESTIMATED_TOAST_HEIGHT = 50;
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

const themeColors = {
  light: {
    toast: '#FFFFFF',
    border: '#EDEDED',
    title: '#171717',
    description: '#171717',
    closeButton: '#A3A3A3',
  },
  dark: {
    toast: '#000000',
    border: '#333333',
    title: '#FFFFFF',
    description: '#EBEBF5',
    closeButton: '#8E8E93',
  },
} as const;

type ToastThemeName = keyof typeof themeColors;

const createThemeStyles = (colors: (typeof themeColors)[ToastThemeName]) =>
  StyleSheet.create({
    toast: { backgroundColor: colors.toast },
    toastBorder: { borderWidth: 1, borderColor: colors.border },
    title: { color: colors.title },
    description: { color: colors.description },
    closeIcon: { color: colors.closeButton },
  });

type ThemeStyles = ReturnType<typeof createThemeStyles>;

// Built once, so every render passes the same style objects.
const themeStyles: Record<ToastThemeName, ThemeStyles> = {
  light: createThemeStyles(themeColors.light),
  dark: createThemeStyles(themeColors.dark),
};

const computeTarget = ({
  index,
  isExpanded,
  toasts,
  heights,
  gap,
}: {
  index: number;
  toasts: ToastState[];
  heights: Record<number, number>;
  isExpanded: boolean;
  gap: number;
}) => {
  const toast = toasts[index];
  const liveIndex = toasts.slice(0, index).filter((t) => !t.removed).length;
  const effIndex = toast?.removed ? index : liveIndex;

  const ownHeight = heights[toast?.id ?? -1] ?? ESTIMATED_TOAST_HEIGHT;

  if (effIndex === 0) {
    return {
      scale: 1,
      height: ownHeight,
      offset: 0,
      opacity: 1,
      liveIndex: effIndex,
    };
  }

  if (!isExpanded) {
    const firstLive = toasts.find((t) => !t.removed);
    const secondLive = toasts.filter((t) => !t.removed)[1];
    const frontHeight =
      heights[firstLive?.id || -1] ||
      heights[secondLive?.id || -1] ||
      ESTIMATED_TOAST_HEIGHT;

    return {
      height: frontHeight,
      offset: gap * effIndex,
      opacity: 0,
      scale: 1 - STACK_SCALE_STEP * effIndex,
      liveIndex: effIndex,
    };
  }

  const sum = toasts.slice(0, index).reduce((prev, curr) => {
    if (curr.removed) return prev;
    return prev + (heights[curr.id] ?? ESTIMATED_TOAST_HEIGHT);
  }, 0);

  return {
    offset: sum + gap * effIndex,
    height: ownHeight,
    opacity: 1,
    scale: 1,
    liveIndex: effIndex,
  };
};

type ToastItemProps = {
  toast: ToastState;
  target: ReturnType<typeof computeTarget>;
  toasterCloseButton: boolean;
  visibleToasts: number;
  position: ToastPosition;
  theme: ThemeStyles;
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

  const closeButtonSetting =
    toast.closeButton !== undefined ? toast.closeButton : toasterCloseButton;
  const showDefaultCloseButton =
    !isPromiseLoading && closeButtonSetting === true;
  const customCloseButton =
    !isPromiseLoading && typeof closeButtonSetting === 'object'
      ? closeButtonSetting
      : null;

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
                  !toast.jsx && theme.toastBorder,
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
                  {toast.jsx ? (
                    toast.jsx
                  ) : (
                    <>
                      {isPromiseLoading
                        ? (toast.icon ?? <ActivityIndicator />)
                        : toast.icon}
                      <View
                        style={[
                          styles.textContainer,
                          toast.styles?.textContainer,
                        ]}
                      >
                        <Text
                          style={[
                            styles.title,
                            theme.title,
                            toast.styles?.title,
                          ]}
                        >
                          {toast.title}
                        </Text>
                        {toast.description && (
                          <Text
                            style={[
                              styles.description,
                              theme.description,
                              toast.styles?.description,
                            ]}
                          >
                            {toast.description}
                          </Text>
                        )}
                      </View>
                      <CloseButton
                        toast={toast}
                        showDefault={showDefaultCloseButton}
                        custom={customCloseButton}
                        theme={theme}
                      />
                    </>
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

const ToastItem = memo(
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

function Toaster({
  closeButton = false,
  position = 'bottom',
  visibleToasts = 3,
  gap = 12,
  offset,
  theme = 'light',
  duration,
  expand = false,
  swipeToDismissDirection = 'left',
}: ToasterProps) {
  const { insets, insetsObserver } = useInsets();
  const systemScheme = useColorScheme();
  const resolvedTheme =
    theme === 'system' ? (systemScheme === 'dark' ? 'dark' : 'light') : theme;
  const resolvedThemeStyles = themeStyles[resolvedTheme];

  useEffect(() => {
    if (duration !== undefined) {
      toastStore.setDefaultDuration(duration);
    }
  }, [duration]);

  useEffect(() => {
    toastStore.setExpanded(expand);
  }, [expand]);

  const resolvedOffset = (() => {
    if (offset !== undefined) return offset;
    const inset = position === 'top' ? insets.top : insets.bottom;
    return inset > 0 ? inset + 8 : 40;
  })();

  const containerStyle = {
    position: 'absolute' as const,
    left: 16,
    right: 16,
    ...(position === 'top'
      ? { top: resolvedOffset }
      : { bottom: resolvedOffset }),
  };

  const { toasts, toastHeights, isExpanded, activeGestureToastId } =
    useSyncExternalStore(
      toastStore.subscribe,
      toastStore.getSnapshot,
      toastStore.getSnapshot
    );

  const overlayRef = useRef<any>(null);

  useEffect(() => {
    if (Platform.OS !== 'android') return;
    const block = activeGestureToastId != null;
    overlayRef.current?.setNativeProps({
      pointerEvents: block ? 'auto' : 'box-none',
    });
  }, [activeGestureToastId]);

  const items: Array<{
    toast: ToastState;
    index: number;
    target: ReturnType<typeof computeTarget>;
  }> = [];

  for (let i = 0; i < toasts.length; i++) {
    const toast = toasts[i]!;
    const target = computeTarget({
      index: i,
      toasts,
      heights: toastHeights,
      isExpanded,
      gap,
    });

    if (target.liveIndex > visibleToasts) continue;

    items.push({ toast, index: i, target });
  }

  return (
    <View
      ref={overlayRef}
      {...insetsObserver}
      style={styles.overlay}
      pointerEvents="box-none"
    >
      <View style={containerStyle} pointerEvents="box-none">
        {[...items].reverse().map(({ toast, target }) => (
          <ToastItem
            key={toast.id}
            toast={toast}
            target={target}
            toasterCloseButton={closeButton}
            visibleToasts={visibleToasts}
            position={position}
            theme={resolvedThemeStyles}
            swipeDirection={swipeToDismissDirection}
          />
        ))}
      </View>
    </View>
  );
}

const CloseButton = ({
  toast,
  showDefault,
  custom,
  theme,
}: {
  toast: ToastState;
  showDefault: boolean;
  custom: ReactNode | null;
  theme: ThemeStyles;
}) => {
  if (custom) return <>{custom}</>;
  if (!showDefault) return null;

  return (
    <Pressable
      onPress={() => toastStore.dismissToast(toast.id)}
      hitSlop={8}
      accessibilityRole="button"
      accessibilityLabel="Close toast"
      style={[styles.closeButton, toast.styles?.closeButton]}
    >
      <Text
        style={[
          styles.closeIcon,
          theme.closeIcon,
          toast.styles?.closeButtonIcon,
        ]}
      >
        ×
      </Text>
    </Pressable>
  );
};

const styles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFill,
  },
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
  textContainer: {
    flex: 1,
    justifyContent: 'center',
  },
  title: {
    fontSize: 14,
  },
  description: {
    fontSize: 12,
    opacity: 0.7,
  },
  closeButton: {
    minWidth: 20,
    minHeight: 20,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 4,
  },
  closeIcon: {
    fontSize: 18,
    lineHeight: 20,
    fontWeight: '400',
  },
});

export {
  Toaster,
  toastApi as toast,
  toastStore,
  type ToastState,
  type SwipeDirection,
  type PromiseInput,
  type PromiseToastMessage,
  type PromiseToastDescription,
  type PromiseToastOptions,
  type ExtendedPromiseToastMessage,
  type PromiseToastResult,
  type ToastPosition,
  type ToastTheme,
  type ToasterProps,
};
