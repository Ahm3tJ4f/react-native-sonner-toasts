import { memo } from 'react';
import {
  Animated,
  I18nManager,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
  type LayoutChangeEvent,
} from 'react-native';
import { ESTIMATED_TOAST_HEIGHT, type Slot } from './stack';
import { toastStore } from './store';
import { useSwipe } from './swipe';
import type { Theme } from './theme';
import { ToastContent } from './toast-content';
import { useTransition } from './transition';
import type { SwipeDirection, ToastPosition } from './types';

type ToastItemProps = Slot & {
  position: ToastPosition;
  toasterCloseButton: boolean;
  swipeDirection: SwipeDirection;
  theme: Theme;
};

function ToastItemView({
  toast,
  height,
  offset,
  scale,
  isVisible,
  showsContent,
  isClipped,
  position,
  toasterCloseButton,
  swipeDirection,
  theme,
}: ToastItemProps) {
  const direction = position === 'top' ? 1 : -1;

  const { scrollViewProps, exitTransform, isSwipedAway } = useSwipe({
    enabled: toast.dismissible !== false && toast.promiseData === undefined,
    direction: swipeDirection,
    isOpen: !toast.removed,
    onTouchStart: () => toastStore.pauseTimer(toast.id),
    onTouchEnd: () => toastStore.resumeTimer(toast.id),
    onDismiss: () => toastStore.dismissToast(toast.id),
  });

  // A toast waits outside the stack until it is measured. It goes back there
  // when it leaves, except after a swipe.
  const isMeasured = height !== undefined;
  const isInside = isMeasured && (!toast.removed || isSwipedAway);
  const outside = height ?? ESTIMATED_TOAST_HEIGHT;

  const translateY = useTransition(
    direction * (isInside ? offset : offset - outside)
  );
  const stackScale = useTransition(scale);
  const opacity = useTransition(
    isMeasured && isVisible && !toast.removed ? 1 : 0
  );
  const contentOpacity = useTransition(showsContent ? 1 : 0);

  const onLayout = (event: LayoutChangeEvent) => {
    const measuredHeight = event.nativeEvent.layout.height;

    if (height === undefined) {
      translateY.setValue(direction * (offset - measuredHeight));
    }
    toastStore.setToastHeight(toast.id, measuredHeight);
  };

  return (
    <View
      // Keeps the native view when the clip goes away. Without it, React Native
      // moves the toast to another parent, and the toast jumps for one frame.
      collapsable={false}
      pointerEvents="box-none"
      style={[
        styles.slot,
        position === 'bottom' && styles.slotBottom,
        isClipped && styles.slotClipped,
      ]}
    >
      <Animated.View
        pointerEvents={isVisible ? 'auto' : 'none'}
        style={[
          toast.styles?.toastContainer,
          {
            opacity,
            transform: [{ translateY }, exitTransform, { scale: stackScale }],
          },
        ]}
      >
        <ScrollView {...scrollViewProps}>
          {/* iOS draws a shadow again each time the opacity of its view changes,
            so the shadow is on a view that does not animate. */}
          <Pressable
            // Without this, VoiceOver cannot reach the close button.
            accessible={false}
            onPress={toastStore.toggleExpand}
            onLayout={onLayout}
            style={[
              styles.toast,
              theme.toast,
              !toast.jsx && theme.border,
              toast.styles?.toast,
            ]}
          >
            <Animated.View
              style={[
                !toast.jsx && styles.toastContent,
                toast.styles?.toastContent,
                !toast.jsx && !toast.description && styles.centeredContent,
                { opacity: contentOpacity },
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
          </Pressable>
        </ScrollView>
      </Animated.View>
    </View>
  );
}

export const ToastItem = memo(ToastItemView);

const styles = StyleSheet.create({
  // Fills the stack area, so a clipped slot cuts only at the front edge.
  slot: {
    ...StyleSheet.absoluteFill,
    paddingHorizontal: 16,
  },
  slotBottom: {
    justifyContent: 'flex-end',
  },
  slotClipped: {
    overflow: 'hidden',
  },
  toast: {
    alignSelf: 'stretch',
    // The ScrollView around it is always left-to-right.
    direction: I18nManager.isRTL ? 'rtl' : 'ltr',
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
