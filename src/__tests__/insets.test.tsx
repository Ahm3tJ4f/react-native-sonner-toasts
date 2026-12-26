import { StyleSheet, type ViewStyle } from 'react-native';
import { act, render, screen } from '@testing-library/react-native';
import {
  SafeAreaInsetsContext,
  type EdgeInsets,
} from 'react-native-safe-area-context';
import { Toaster } from '../index';

// Undo the mock in jest.setup.js.
jest.mock('react-native-safe-area-context', () =>
  jest.requireActual('react-native-safe-area-context')
);

const insets: EdgeInsets = { top: 50, right: 0, bottom: 30, left: 0 };

const getOverlay = () => screen.root!;
const getStackStyle = () => {
  const stack = getOverlay().children[0];
  if (typeof stack !== 'object') throw new Error('The stack is not a view');
  return StyleSheet.flatten<ViewStyle>(stack.props.style);
};

describe('safe area', () => {
  it('works without a SafeAreaProvider', async () => {
    await render(<Toaster />);
    expect(getStackStyle()?.bottom).toBe(40);
  });

  it('uses the insets of react-native-safe-area-context', async () => {
    await render(
      <SafeAreaInsetsContext.Provider value={insets}>
        <Toaster position="top" />
      </SafeAreaInsetsContext.Provider>
    );
    expect(getStackStyle()?.top).toBe(58);
  });

  it('prefers the insets of React Native', async () => {
    await render(
      <SafeAreaInsetsContext.Provider value={insets}>
        <Toaster />
      </SafeAreaInsetsContext.Provider>
    );
    await act(() => {
      getOverlay().props.experimental_onSafeAreaInsetsChange({
        nativeEvent: { insets: { ...insets, bottom: 20 } },
      });
    });
    expect(getStackStyle()?.bottom).toBe(28);
  });

  it('uses the offset prop as it is', async () => {
    await render(
      <SafeAreaInsetsContext.Provider value={insets}>
        <Toaster offset={5} />
      </SafeAreaInsetsContext.Provider>
    );
    expect(getStackStyle()?.bottom).toBe(5);
  });
});
