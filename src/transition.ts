import { useState } from 'react';
import { Animated, Platform } from 'react-native';

export const useNativeDriver = Platform.OS !== 'web';

// A value that is native from the start never needs a React commit to move.
export const useNativeValue = (initialValue: number) => {
  const [value] = useState(
    () => new Animated.Value(initialValue, { useNativeDriver })
  );
  return value;
};
