import { useEffect, useRef, useState, type ComponentRef } from 'react';
import {
  Animated,
  Easing,
  Platform,
  StyleSheet,
  useWindowDimensions,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  type ScrollView,
  type ScrollViewProps,
} from 'react-native';
import { useNativeValue } from './transition';
import type { SwipeDirection } from './types';

type ScrollEvent = NativeSyntheticEvent<NativeScrollEvent>;

// Empty space on each side of the toast. It is larger than a phone or tablet,
// because Android cuts the scroll offset while the toast grows. With less
// space, the toast would move to the side when the user turns the device.
const SPACE = 2000;

// On React Native 0.83, Android does not report a drag that the system cancels,
// for example for a back gesture. 0.89 does. So a drag has a time limit.
const MAX_DRAG_TIME = 5000;

const DISMISS_THRESHOLD = { left: 40, up: 16 };
// In points per millisecond. Android also starts a fling at this speed.
const FLICK_VELOCITY = 0.05;

type SwipeOptions = {
  enabled: boolean;
  direction: SwipeDirection;
  // False while the toast leaves.
  isOpen: boolean;
  onTouchStart: () => void;
  // The finger is up, and the toast stays.
  onTouchEnd: () => void;
  onDismiss: () => void;
};

// The toast is the middle of a ScrollView, with empty space on each side.
// So a swipe is a native scroll, and it does not wait for JavaScript.
export const useSwipe = ({
  enabled,
  direction,
  isOpen,
  onTouchStart,
  onTouchEnd,
  onDismiss,
}: SwipeOptions) => {
  const screen = useWindowDimensions();
  const scrollView = useRef<ComponentRef<typeof ScrollView>>(null);
  const exit = useNativeValue(0);
  const [isSwipedAway, setSwipedAway] = useState(false);
  // The state is too late when two scroll events come before the next render.
  const hasLeft = useRef(false);
  const dragLimit = useRef(0);

  const isHorizontal = direction === 'left';
  const axis = isHorizontal ? 'x' : 'y';
  // How far a swipe takes the toast. For `up`, the edge of the screen is near.
  const travel = isHorizontal ? screen.width : screen.height / 5;

  useEffect(() => {
    // The app can open a swiped toast again with the same id.
    if (!isOpen || !isSwipedAway) return;
    hasLeft.current = false;
    setSwipedAway(false);
    scrollView.current?.scrollTo({ [axis]: SPACE });
    Animated.timing(exit, {
      toValue: 0,
      duration: 300,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  }, [axis, exit, isOpen, isSwipedAway]);

  // The ScrollView already moves the toast. This makes a slow toast faster.
  const leave = (scrolled: number) => {
    if (hasLeft.current) return;
    hasLeft.current = true;
    setSwipedAway(true);
    Animated.timing(exit, {
      toValue: -Math.sign(scrolled) * travel,
      duration: 160,
      easing: Easing.quad,
      useNativeDriver: true,
    }).start();
    onDismiss();
  };

  const onScrollBeginDrag = () => {
    onTouchStart();
    if (Platform.OS !== 'android') return;
    clearTimeout(dragLimit.current);
    dragLimit.current = setTimeout(() => {
      scrollView.current?.scrollTo({ [axis]: SPACE });
      onTouchEnd();
    }, MAX_DRAG_TIME);
  };

  const onScrollEndDrag = ({ nativeEvent }: ScrollEvent) => {
    clearTimeout(dragLimit.current);

    const scrolled = nativeEvent.contentOffset[axis] - SPACE;
    const speed = nativeEvent.velocity?.[axis] ?? 0;
    // iOS gives the speed of the scroll, Android the speed of the finger.
    const velocity = Platform.OS === 'ios' ? speed : -speed;
    const isFlick = Math.abs(velocity) > FLICK_VELOCITY;

    const isLeaving = isFlick
      ? velocity * scrolled > 0
      : Math.abs(scrolled) > DISMISS_THRESHOLD[direction];

    if (!isLeaving) {
      onTouchEnd();
      return;
    }
    // After a slow drag, the ScrollView starts to go back to the middle.
    if (!isFlick) {
      scrollView.current?.scrollTo({
        [axis]: SPACE + Math.sign(scrolled) * travel,
      });
    }
    leave(scrolled);
  };

  // The ScrollView can also take the toast away without a decision above, for
  // example with a mouse wheel.
  const onMomentumScrollEnd = ({ nativeEvent }: ScrollEvent) => {
    const scrolled = nativeEvent.contentOffset[axis] - SPACE;
    if (Math.abs(scrolled) > travel / 2) leave(scrolled);
  };

  const scrollViewProps = {
    ref: scrollView,
    horizontal: isHorizontal,
    scrollEnabled: enabled,
    contentOffset: isHorizontal ? { x: SPACE, y: 0 } : { x: 0, y: SPACE },
    snapToOffsets: [SPACE - travel, SPACE, SPACE + travel],
    snapToStart: false,
    snapToEnd: false,
    // JavaScript needs only the first scroll event, to cancel a tap.
    scrollEventThrottle: 1000,
    // TalkBack scrolls a list when the user goes to the next item. Without the
    // ScrollView in its tree, it does not move the toast.
    importantForAccessibility: 'no',
    keyboardShouldPersistTaps: 'always',
    overScrollMode: 'never',
    scrollsToTop: false,
    showsHorizontalScrollIndicator: false,
    showsVerticalScrollIndicator: false,
    style: styles.scrollView,
    contentContainerStyle: [
      styles.content,
      isHorizontal ? styles.horizontalSpace : styles.verticalSpace,
    ],
    onTouchStart,
    onTouchEnd,
    onTouchCancel: onTouchEnd,
    onScrollBeginDrag,
    onScrollEndDrag,
    onMomentumScrollEnd,
  } satisfies ScrollViewProps & { ref: typeof scrollView };

  return {
    scrollViewProps,
    isSwipedAway,
    exitTransform: isHorizontal ? { translateX: exit } : { translateY: exit },
  };
};

const styles = StyleSheet.create({
  scrollView: {
    alignSelf: 'stretch',
    flexGrow: 0,
    overflow: 'visible',
    // Right-to-left scroll offsets are different on iOS and Android.
    direction: 'ltr',
  },
  content: {
    flexDirection: 'column',
    // The empty space does not take touches.
    pointerEvents: 'box-none',
  },
  // The negative margin takes the space out of the layout again, so the
  // ScrollView has the size of the toast. `left` and `top` undo the shift of
  // the margin.
  horizontalSpace: {
    flexGrow: 1,
    paddingHorizontal: SPACE,
    marginHorizontal: -SPACE,
    left: SPACE,
  },
  verticalSpace: {
    paddingVertical: SPACE,
    marginVertical: -SPACE,
    top: SPACE,
  },
});
