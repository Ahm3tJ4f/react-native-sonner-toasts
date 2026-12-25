import { useContext, useState, type Context } from 'react';

type Insets = { top: number; bottom: number };

const NO_INSETS: Insets = { top: 0, bottom: 0 };

// React Native 0.89 and later report the safe area.
// Older versions use this package, if the app has it.
let SafeAreaInsetsContext: Context<Insets | null> | undefined;
try {
  SafeAreaInsetsContext =
    require('react-native-safe-area-context').SafeAreaInsetsContext;
} catch {}

const usePackageInsets = SafeAreaInsetsContext
  ? () => useContext(SafeAreaInsetsContext!)
  : () => null;

// Spread `insetsObserver` on a View that fills the screen.
export const useInsets = () => {
  const [coreInsets, setCoreInsets] = useState<Insets | null>(null);
  const packageInsets = usePackageInsets();

  const insetsObserver = {
    experimental_onSafeAreaInsetsChange: (event: {
      nativeEvent: { insets: Insets };
    }) => setCoreInsets(event.nativeEvent.insets),
  };

  return { insets: coreInsets ?? packageInsets ?? NO_INSETS, insetsObserver };
};
