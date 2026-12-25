import { useEffect, useRef, useSyncExternalStore } from 'react';
import { Platform, StyleSheet, useColorScheme, View } from 'react-native';
import { useInsets } from './insets';
import { computeTarget } from './stack';
import { toastStore } from './store';
import { themes } from './theme';
import { ToastItem } from './toast-item';
import type { ToasterProps, ToastState } from './types';

export function Toaster({
  closeButton = false,
  position = 'bottom',
  visibleToasts = 3,
  gap = 12,
  offset,
  theme = 'light',
  duration,
  expand,
  swipeToDismissDirection = 'left',
}: ToasterProps) {
  const { insets, insetsObserver } = useInsets();
  const systemScheme = useColorScheme();
  const resolvedTheme =
    theme === 'system' ? (systemScheme === 'dark' ? 'dark' : 'light') : theme;

  useEffect(() => {
    if (duration !== undefined) {
      toastStore.setDefaultDuration(duration);
    }
  }, [duration]);

  useEffect(() => {
    if (expand !== undefined) toastStore.setDefaultExpanded(expand);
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
      style={StyleSheet.absoluteFill}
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
            theme={themes[resolvedTheme]}
            swipeDirection={swipeToDismissDirection}
          />
        ))}
      </View>
    </View>
  );
}
