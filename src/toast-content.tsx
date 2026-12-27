import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { toastStore } from './store';
import type { Theme } from './theme';
import type { ToastState } from './types';

type ToastContentProps = {
  toast: ToastState;
  toasterCloseButton: boolean;
  theme: Theme;
};

export function ToastContent({
  toast,
  toasterCloseButton,
  theme,
}: ToastContentProps) {
  const isLoading = toast.promiseData !== undefined;

  return (
    <>
      {toast.icon ?? (isLoading && <ActivityIndicator />)}
      <View style={[styles.textContainer, toast.styles?.textContainer]}>
        <Text style={[styles.title, theme.title, toast.styles?.title]}>
          {toast.title}
        </Text>
        {toast.description && (
          <Text
            style={[
              styles.description,
              theme.description,
              toast.styles?.description,
            ]}
          >
            {toast.description}
          </Text>
        )}
      </View>
      {!isLoading && (
        <CloseButton
          toast={toast}
          toasterCloseButton={toasterCloseButton}
          theme={theme}
        />
      )}
    </>
  );
}

function CloseButton({ toast, toasterCloseButton, theme }: ToastContentProps) {
  const closeButton =
    toast.closeButton === undefined ? toasterCloseButton : toast.closeButton;

  if (typeof closeButton === 'object') return closeButton;
  if (closeButton !== true) return null;

  return (
    <Pressable
      onPress={() => toastStore.dismissToast(toast.id)}
      hitSlop={8}
      accessibilityRole="button"
      accessibilityLabel="Close toast"
      style={[styles.closeButton, toast.styles?.closeButton]}
    >
      <Text
        style={[
          styles.closeIcon,
          theme.closeIcon,
          toast.styles?.closeButtonIcon,
        ]}
      >
        ×
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  textContainer: {
    flex: 1,
    justifyContent: 'center',
  },
  title: {
    fontSize: 14,
  },
  description: {
    fontSize: 12,
    opacity: 0.7,
  },
  closeButton: {
    minWidth: 20,
    minHeight: 20,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 4,
  },
  closeIcon: {
    fontSize: 18,
    lineHeight: 20,
    fontWeight: '400',
  },
});
