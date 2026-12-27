import { useSyncExternalStore } from 'react';
import { toastStore } from 'react-native-sonner-toasts';
import { now } from './now';

type Kind = 'Opened' | 'Dismissed' | 'Timed out';
type ToastEvent = {
  key: number;
  kind: Kind;
  name: string;
  ms: number;
  // How many times it happened in a row.
  count: number;
};

type Analytics = {
  opened: number;
  dismissed: number;
  timedOut: number;
  onScreen: number;
  // From the call of `toast()` until the toast is laid out.
  openTimes: number[];
  events: ToastEvent[];
};

const EMPTY: Analytics = {
  opened: 0,
  dismissed: 0,
  timedOut: 0,
  onScreen: 0,
  openTimes: [],
  events: [],
};

let analytics = EMPTY;
let nextName = 'Toast';
let nextKey = 0;
const listeners = new Set<() => void>();
const openToasts = new Map<
  number,
  { name: string; openedAt: number; isMeasured: boolean }
>();

const update = (patch: Partial<Analytics>) => {
  analytics = { ...analytics, ...patch };
  listeners.forEach((listener) => listener());
};

const addEvent = (kind: Kind, name: string, ms: number) => {
  const [last, ...older] = analytics.events;
  return last?.kind === kind && last.name === name
    ? [{ ...last, ms, count: last.count + 1 }, ...older]
    : [{ key: nextKey++, kind, name, ms, count: 1 }, ...analytics.events].slice(
        0,
        8
      );
};

// Counts a toast. Use it around the options of the toast.
export const track = <T extends object>(name: string, options?: T) => {
  nextName = name;
  const openedAt = Date.now();
  const closed = () => Date.now() - openedAt;

  return {
    ...(options as T),
    onDismiss: () =>
      update({
        dismissed: analytics.dismissed + 1,
        events: addEvent('Dismissed', name, closed()),
      }),
    onAutoClose: () =>
      update({
        timedOut: analytics.timedOut + 1,
        events: addEvent('Timed out', name, closed()),
      }),
  };
};

toastStore.subscribe(() => {
  const { toasts, toastHeights } = toastStore.getSnapshot();
  const onScreen = toasts.filter((toast) => !toast.removed).length;

  for (const { id } of toasts) {
    const known = openToasts.get(id);
    if (!known) {
      openToasts.set(id, {
        name: nextName,
        openedAt: now(),
        isMeasured: false,
      });
      update({ opened: analytics.opened + 1 });
    } else if (!known.isMeasured && toastHeights[id] !== undefined) {
      known.isMeasured = true;
      const ms = now() - known.openedAt;
      update({
        openTimes: [ms, ...analytics.openTimes].slice(0, 50),
        events: addEvent('Opened', known.name, ms),
      });
    }
  }
  for (const id of openToasts.keys()) {
    if (!toasts.some((toast) => toast.id === id)) openToasts.delete(id);
  }
  if (onScreen !== analytics.onScreen) update({ onScreen });
});

// A swipe can close a toast while the app still updates it.
export const isOpen = (id: number) =>
  toastStore
    .getSnapshot()
    .toasts.some((toast) => toast.id === id && !toast.removed);

export const resetAnalytics = () =>
  update({ ...EMPTY, onScreen: analytics.onScreen });

export const useAnalytics = () =>
  useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    () => analytics
  );
