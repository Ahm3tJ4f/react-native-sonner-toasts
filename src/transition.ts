import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Platform } from 'react-native';

const ANIMATION_DURATION = 400;
const EASE = Easing.bezier(0.25, 0.1, 0.25, 1);

export const useNativeDriver = Platform.OS !== 'web';

// A value that is native from the start never needs a React commit to move.
export const useNativeValue = (initialValue: number) => {
  const [value] = useState(
    () => new Animated.Value(initialValue, { useNativeDriver })
  );
  return value;
};

// Animates to `target` each time it changes, but not on mount.
export const useTransition = (target: number) => {
  const value = useNativeValue(target);
  const lastTarget = useRef(target);

  useEffect(() => {
    if (lastTarget.current === target) return;
    lastTarget.current = target;

    Animated.timing(value, {
      toValue: target,
      duration: ANIMATION_DURATION,
      easing: EASE,
      useNativeDriver,
    }).start();
  }, [value, target]);

  return value;
};
