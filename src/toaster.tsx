import { useEffect, useSyncExternalStore } from 'react';
import { StyleSheet, useColorScheme, View } from 'react-native';
import { useInsets } from './insets';
import { layoutStack } from './stack';
import { toastStore } from './store';
import { themes } from './theme';
import { ToastItem } from './toast-item';
import type { ToasterProps } from './types';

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
  const state = useSyncExternalStore(
    toastStore.subscribe,
    toastStore.getSnapshot,
    toastStore.getSnapshot
  );
  const systemTheme = useColorScheme() === 'dark' ? 'dark' : 'light';
  const { insets, insetsObserver } = useInsets();

  useEffect(() => {
    if (duration !== undefined) toastStore.setDefaultDuration(duration);
  }, [duration]);

  useEffect(() => {
    if (expand !== undefined) toastStore.setDefaultExpanded(expand);
  }, [expand]);

  const inset = insets[position];
  const edge = offset ?? (inset > 0 ? inset + 8 : 40);

  return (
    <View
      {...insetsObserver}
      style={StyleSheet.absoluteFill}
      pointerEvents="box-none"
    >
      <View
        // iOS lays out a view again in every frame while it moves over the edge
        // of the safe area. This view ends before that edge, so iOS does not do
        // that for the toasts in it.
        collapsable={false}
        style={[StyleSheet.absoluteFill, { [position]: edge }]}
        pointerEvents="box-none"
      >
        {layoutStack(state, gap, visibleToasts)
          .reverse()
          .map((slot) => (
            <ToastItem
              key={slot.toast.id}
              {...slot}
              position={position}
              toasterCloseButton={closeButton}
              swipeDirection={swipeToDismissDirection}
              theme={themes[theme === 'system' ? systemTheme : theme]}
            />
          ))}
      </View>
    </View>
  );
}
