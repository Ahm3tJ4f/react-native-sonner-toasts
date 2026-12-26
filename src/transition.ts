import { useEffect, useRef } from 'react';
import { Animated, Easing, useAnimatedValue } from 'react-native';

const ANIMATION_DURATION = 400;
const EASE = Easing.bezier(0.25, 0.1, 0.25, 1);

// A value that is native from the start never needs a React commit to move.
export const useNativeValue = (initialValue: number) =>
  useAnimatedValue(initialValue, { useNativeDriver: true });

export const animateTo = (value: Animated.Value, target: number) =>
  Animated.timing(value, {
    toValue: target,
    duration: ANIMATION_DURATION,
    easing: EASE,
    useNativeDriver: true,
  });

// Animates to `target` each time it changes, but not on mount.
export const useTransition = (target: number) => {
  const value = useNativeValue(target);
  const lastTarget = useRef(target);

  useEffect(() => {
    if (lastTarget.current === target) return;
    lastTarget.current = target;

    animateTo(value, target).start();
  }, [value, target]);

  return value;
};
