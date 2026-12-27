import { memo, useMemo } from 'react';
import {
  Animated,
  I18nManager,
  Platform,
  ScrollView,
  StyleSheet,
  View,
  type LayoutChangeEvent,
} from 'react-native';
import { Card } from './card';
import { ESTIMATED_TOAST_HEIGHT, type Slot } from './stack';
import { toastStore } from './store';
import { useSwipe } from './swipe';
import type { Theme } from './theme';
import { ToastContent } from './toast-content';
import { useTransition } from './transition';
import type { SwipeDirection, ToastPosition, ToastState } from './types';

type ToastItemProps = Slot & {
  position: ToastPosition;
  toasterCloseButton: boolean;
  swipeDirection: SwipeDirection;
  theme: Theme;
};

const useCardStyles = (toast: ToastState, theme: Theme) => {
  const isText = !toast.jsx;
  const userStyle = toast.styles?.toast;

  // The card draws its halves again only when this style is a new object.
  const cardStyle = useMemo(
    () => [styles.toast, theme.toast, isText && theme.border, userStyle],
    [theme, isText, userStyle]
  );
  const contentStyle = [
    isText && styles.toastContent,
    toast.styles?.toastContent,
    isText && !toast.description && styles.centeredContent,
  ];
  return { cardStyle, contentStyle };
};

function ToastItemView({
  toast,
  height,
  visibleHeight,
  offset,
  scale,
  isVisible,
  showsContent,
  peekHeight,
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
  const { cardStyle, contentStyle } = useCardStyles(toast, theme);

  const onLayout = (event: LayoutChangeEvent) => {
    const measuredHeight = event.nativeEvent.layout.height;

    if (height === undefined) {
      translateY.setValue(direction * (offset - measuredHeight));
    }
    toastStore.setToastHeight(toast.id, measuredHeight);
  };

  return (
    <View
      pointerEvents="box-none"
      style={[styles.slot, position === 'bottom' && styles.slotBottom]}
    >
      <Animated.View
        // A collapsed toast can be taller than it looks, so it takes no touches.
        pointerEvents={isVisible && showsContent ? 'auto' : 'none'}
        style={[
          toast.styles?.toastContainer,
          {
            opacity,
            transformOrigin: position,
            transform: [{ translateY }, exitTransform, { scale: stackScale }],
          },
        ]}
      >
        <ScrollView {...scrollViewProps}>
          {/* iOS draws a shadow again each time the opacity of its view changes,
            so the shadow is on a view that does not animate. */}
          <Card
            height={height}
            visibleHeight={visibleHeight}
            frontEdge={position}
            // A tap on the edges behind the front toast expands the stack.
            backSlop={peekHeight}
            onPress={toastStore.toggleExpand}
            onLayout={onLayout}
            style={cardStyle}
            contentStyle={[contentStyle, { opacity: contentOpacity }]}
          >
            {toast.jsx || (
              <ToastContent
                toast={toast}
                toasterCloseButton={toasterCloseButton}
                theme={theme}
              />
            )}
          </Card>
        </ScrollView>
      </Animated.View>
    </View>
  );
}

export const ToastItem = memo(ToastItemView);

const styles = StyleSheet.create({
  slot: {
    ...StyleSheet.absoluteFill,
    paddingHorizontal: 16,
  },
  slotBottom: {
    justifyContent: 'flex-end',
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
