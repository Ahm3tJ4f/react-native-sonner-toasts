import { render, screen } from '@testing-library/react-native';
import { Toaster } from '../index';

jest.mock('react-native-safe-area-context', () => {
  throw new Error('Cannot find module');
});

it('works when react-native-safe-area-context is not installed', async () => {
  await render(<Toaster />);
  expect(screen.root).toBeOnTheScreen();
});
