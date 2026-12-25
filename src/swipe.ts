import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  Dimensions,
  Easing,
  PanResponder,
  Platform,
  type PanResponderGestureState,
} from 'react-native';
import { useNativeDriver, useNativeValue } from './transition';
import type { SwipeDirection } from './types';

const DEAD_ZONE = 8;

const AXES = {
  left: { main: 'dx', cross: 'dy', size: 'width', dismissThreshold: 40 },
  up: { main: 'dy', cross: 'dx', size: 'height', dismissThreshold: 16 },
} as const;

type SwipeOptions = {
  enabled: boolean;
  direction: SwipeDirection;
  // False while the toast leaves.
  isOpen: boolean;
  onTouchStart: () => void;
  // The toast stays on screen.
  onTouchEnd: () => void;
  onTap: () => void;
  onDismiss: () => void;
};

const comeBack = (distance: Animated.Value) =>
  Animated.timing(distance, {
    toValue: 0,
    duration: 300,
    easing: Easing.elastic(0.8),
    useNativeDriver,
  }).start();

export const useSwipe = (options: SwipeOptions) => {
  const { direction } = options;
  const distance = useNativeValue(0);
  const latest = useRef(options);
  const isSwipedAway = useRef(false);

  useEffect(() => {
    latest.current = options;

    // The app can open a swiped toast again with the same id.
    if (isSwipedAway.current && options.isOpen) {
      isSwipedAway.current = false;
      comeBack(distance);
    }
  });

  const [panHandlers] = useState(() => {
    let isSwiping = false;
    const getAxis = () => AXES[latest.current.direction];

    const isSwipe = (gesture: PanResponderGestureState) => {
      const { main, cross } = getAxis();
      const moved = Math.abs(gesture[main]);
      if (!latest.current.enabled || moved <= DEAD_ZONE) return false;

      // On Android, a diagonal drag also counts. A thumb moves in an arc.
      return (
        Platform.OS === 'android' || moved > Math.abs(gesture[cross]) * 1.2
      );
    };

    const flyOut = (moved: number) => {
      const screenSize = Dimensions.get('window')[getAxis().size];

      Animated.timing(distance, {
        toValue: Math.sign(moved) * screenSize,
        duration: 250,
        easing: Easing.inOut(Easing.ease),
        useNativeDriver,
      }).start(({ finished }) => {
        if (!finished) return;
        isSwipedAway.current = true;
        latest.current.onDismiss();
      });
    };

    const stay = () => {
      latest.current.onTouchEnd();
      if (isSwiping) comeBack(distance);
    };

    return PanResponder.create({
      // On Android, the owner of a touch stops a ScrollView from taking it.
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: (_, gesture) => isSwipe(gesture),
      onPanResponderTerminationRequest: () => !isSwiping,

      onPanResponderGrant: () => {
        isSwiping = false;
        latest.current.onTouchStart();
      },

      onPanResponderMove: (_, gesture) => {
        isSwiping ||= isSwipe(gesture);
        if (isSwiping) distance.setValue(gesture[getAxis().main]);
      },

      onPanResponderRelease: (_, gesture) => {
        const { main, dismissThreshold } = getAxis();
        const moved = gesture[main];

        if (isSwiping && Math.abs(moved) >= dismissThreshold) {
          flyOut(moved);
          return;
        }

        stay();
        const isStill = Math.hypot(gesture.dx, gesture.dy) <= DEAD_ZONE;
        if (!isSwiping && isStill) latest.current.onTap();
      },

      onPanResponderTerminate: stay,
    }).panHandlers;
  });

  // New nodes on every render would make Animated attach them again.
  const [swipeTransform, swipeOpacity] = useMemo(() => {
    const screenSize = Dimensions.get('window')[AXES[direction].size];

    return [
      direction === 'left'
        ? { translateX: distance }
        : { translateY: distance },
      distance.interpolate({
        inputRange: [-screenSize, 0, screenSize],
        outputRange: [0, 1, 0],
        extrapolate: 'clamp',
      }),
    ];
  }, [direction, distance]);

  return { panHandlers, swipeTransform, swipeOpacity };
};
