import { useSyncExternalStore } from 'react';
import { toast, toastStore } from 'react-native-sonner-toasts';
import { look } from '../toasts/parts';
import { track } from './analytics';
import { finishTest, startTest, type TestResult } from './monitor';
import { now } from './now';

const wait = (ms: number) =>
  new Promise<void>((resolve) => {
    setTimeout(resolve, ms);
  });

const block = (ms: number) => {
  const end = now() + ms;
  while (now() < end);
};

const openThree = async () => {
  const options = { duration: Infinity, styles: look() };
  const description = 'It is taller, so its card has to change its height.';
  toast('A tall toast at the back', track('Test', { ...options, description }));
  await wait(120);
  toast('The second toast', track('Test', options));
  await wait(120);
  toast('Swipe me', track('Test', options));
  await wait(700);
};

export type StressTest = {
  title: string;
  hint: string;
  run: () => Promise<void>;
};

export const STRESS_TESTS: StressTest[] = [
  {
    title: 'Freeze JavaScript',
    hint: 'The stack opens while JavaScript stands still for 2 seconds.',
    run: async () => {
      await openThree();
      toastStore.setExpanded(true);
      // The animation starts, and then JavaScript stops.
      await wait(50);
      block(2000);
      await wait(200);
      toastStore.setExpanded(false);
      await wait(500);
    },
  },
  {
    title: 'Busy app',
    hint: 'JavaScript is blocked most of the time for 8 seconds. Swipe a toast.',
    run: async () => {
      await openThree();
      const end = now() + 8000;
      while (now() < end) {
        block(130);
        await wait(20);
      }
    },
  },
  {
    title: '100 toasts at once',
    hint: 'All of them in the same moment.',
    run: async () => {
      const styles = look();
      for (let i = 1; i <= 100; i++) {
        toast(`Toast ${i}`, track('Test', { styles }));
      }
      await wait(1500);
    },
  },
  {
    title: 'Rapid fire',
    hint: '25 toasts, one every 90 ms.',
    run: async () => {
      const styles = look();
      for (let i = 1; i <= 25; i++) {
        toast(`Toast ${i}`, track('Test', { styles }));
        await wait(90);
      }
      await wait(600);
    },
  },
  {
    title: 'Open and close',
    hint: 'The stack opens and closes 5 times.',
    run: async () => {
      await openThree();
      for (let i = 0; i < 5; i++) {
        toastStore.setExpanded(true);
        await wait(480);
        toastStore.setExpanded(false);
        await wait(480);
      }
    },
  },
];

type StressState = {
  running?: string;
  last?: { title: string; result: TestResult };
};

// Not in a component, because a test goes on when you change the tab.
let state: StressState = {};
const listeners = new Set<() => void>();

const setState = (next: StressState) => {
  state = next;
  listeners.forEach((listener) => listener());
};

export const useStressState = () =>
  useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    () => state
  );

export const runStressTest = async ({ title, run }: StressTest) => {
  if (state.running) return;
  setState({ ...state, running: title });
  toast.dismiss();
  await wait(350);
  startTest();
  await run();
  // The closing animation is part of the test.
  toast.dismiss();
  await wait(500);
  finishTest((result) => setState({ last: { title, result } }));
};
