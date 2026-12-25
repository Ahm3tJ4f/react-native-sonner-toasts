import { isValidElement, type ReactNode } from 'react';
import type {
  AddToastInput,
  ExtendedPromiseToastMessage,
  PromiseData,
  PromiseDataInput,
  PromiseInput,
  PromiseToastOptions,
  PromiseToastResult,
  State,
  Subscriber,
  ToastOptions,
  ToastState,
} from './types';

const TIME_BEFORE_UNMOUNT = 200;
const DEFAULT_TOAST_DURATION = 3000;

type Timeout = ReturnType<typeof setTimeout>;

type ToastTimer = {
  // Undefined while the timer is paused or has an infinite duration.
  handle?: Timeout;
  remaining: number;
  startedAt: number;
};

const INITIAL_STATE: State = {
  toasts: [],
  toastHeights: {},
  isExpanded: false,
  activeGestureToastId: null,
};

let state = INITIAL_STATE;
let toastCounter = 1;
let defaultDuration = DEFAULT_TOAST_DURATION;
let defaultExpanded = false;

const timers = new Map<number, ToastTimer>();
const removalTimeouts = new Map<number, Timeout>();
const subscribers = new Set<Subscriber>();

const setState = (patch: Partial<State>) => {
  state = { ...state, ...patch };
  subscribers.forEach((notify) => notify());
};

const findToast = (id: number) => state.toasts.find((t) => t.id === id);

const countLiveToasts = () => state.toasts.filter((t) => !t.removed).length;

// Timers

const clearTimer = (id: number) => {
  const timer = timers.get(id);
  if (timer?.handle) clearTimeout(timer.handle);
  timers.delete(id);
};

const pauseTimer = (id: number) => {
  const timer = timers.get(id);
  if (!timer?.handle) return;

  clearTimeout(timer.handle);
  timer.handle = undefined;
  timer.remaining -= Date.now() - timer.startedAt;
};

const resumeTimer = (id: number) => {
  const timer = timers.get(id);
  if (!timer || timer.handle || state.isExpanded) return;
  if (timer.remaining === Infinity) return;

  timer.startedAt = Date.now();
  timer.handle = setTimeout(() => {
    const toast = findToast(id);
    closeToasts([id]);
    toast?.onAutoClose?.();
  }, timer.remaining);
};

const startTimer = (id: number, duration: number) => {
  clearTimer(id);
  timers.set(id, { remaining: duration, startedAt: 0 });
  resumeTimer(id);
};

// Stack

const setExpanded = (isExpanded: boolean) => {
  if (state.isExpanded === isExpanded) return;
  setState({ isExpanded });
  timers.forEach((_, id) => (isExpanded ? pauseTimer(id) : resumeTimer(id)));
};

const toggleExpand = () => {
  // One toast looks the same expanded, so a tap must not pause its timer.
  if (!state.isExpanded && countLiveToasts() < 2) return;
  setExpanded(!state.isExpanded);
};

const setActiveGestureToastId = (activeGestureToastId: number | null) => {
  if (state.activeGestureToastId === activeGestureToastId) return;
  setState({ activeGestureToastId });
};

const setToastHeight = (id: number, height: number) =>
  setState({ toastHeights: { ...state.toastHeights, [id]: height } });

// Toasts

const createId = () => {
  // The app can use the same number for its own toast.
  while (findToast(toastCounter)) toastCounter++;
  return toastCounter++;
};

const addToast = ({ message, id = createId(), ...options }: AddToastInput) => {
  const existing = findToast(id);
  const toast: ToastState = {
    ...existing,
    ...options,
    id,
    title: message,
    removed: false,
  };

  removalTimeouts.delete(id);
  setState({
    toasts: existing
      ? state.toasts.map((t) => (t.id === id ? toast : t))
      : [toast, ...state.toasts],
  });

  if (toast.promiseData) clearTimer(id);
  else startTimer(id, toast.duration ?? defaultDuration);

  if (options.promiseData) settlePromise(id, options.promiseData);

  return id;
};

const removeToasts = (ids: number[]) => {
  const toastHeights = { ...state.toastHeights };
  for (const id of ids) {
    removalTimeouts.delete(id);
    delete toastHeights[id];
  }
  setState({
    toasts: state.toasts.filter((t) => !ids.includes(t.id)),
    toastHeights,
  });
};

// Starts the exit animation, then removes the toasts.
const closeToasts = (ids: number[]) => {
  const timeout = setTimeout(() => {
    // A toast that came back has no removal timeout, or a newer one.
    removeToasts(ids.filter((id) => removalTimeouts.get(id) === timeout));
  }, TIME_BEFORE_UNMOUNT);

  for (const id of ids) {
    clearTimer(id);
    removalTimeouts.set(id, timeout);
  }

  setState({
    toasts: state.toasts.map((t) =>
      ids.includes(t.id) ? { ...t, removed: true } : t
    ),
  });

  const liveToasts = countLiveToasts();
  if (liveToasts === 0) setExpanded(defaultExpanded);
  else if (liveToasts === 1 && !defaultExpanded) setExpanded(false);
};

const dismissToasts = (toasts: ToastState[]) => {
  const live = toasts.filter((t) => !t.removed);
  if (live.length === 0) return;

  closeToasts(live.map((t) => t.id));
  live.forEach((t) => t.onDismiss?.());
};

const dismissToast = (id: number) =>
  dismissToasts(state.toasts.filter((t) => t.id === id));

// Promises

const isFailedResponse = (data: any): data is Response =>
  data?.ok === false && typeof data.status === 'number';

const isToastOptions = (value: unknown): value is PromiseToastOptions =>
  typeof value === 'object' && value !== null && !isValidElement(value);

const resolveWith = async (input: unknown, data: unknown) =>
  typeof input === 'function' ? await input(data) : input;

const toToastOptions = async (
  input: ExtendedPromiseToastMessage<any>,
  data: unknown,
  description?: PromiseData['description']
): Promise<PromiseToastOptions> => {
  const result = await resolveWith(input, data);
  const options = isToastOptions(result) ? result : { message: result };
  const text = await resolveWith(description, data);

  return text === undefined ? options : { ...options, description: text };
};

const resolveResponse = async (
  response: unknown,
  { success, error = 'An error occurred', description }: PromiseData
) => {
  if (isFailedResponse(response)) {
    const reason = `HTTP error! status: ${response.status}`;
    return toToastOptions(error, reason, description);
  }
  if (response instanceof Error) {
    return toToastOptions(error, response, description);
  }

  const message = isValidElement(response) ? response : success;
  if (message === undefined) return undefined;
  return toToastOptions(message, response, description);
};

const settlePromise = async (id: number, promiseData: PromiseData) => {
  // The toast can be gone, or its id can belong to a newer promise.
  const isCurrent = () => findToast(id)?.promiseData === promiseData;
  let options: PromiseToastOptions | undefined;

  try {
    const response = await promiseData.promise;
    if (isCurrent()) options = await resolveResponse(response, promiseData);
  } catch (reason) {
    const { error } = promiseData;
    if (isCurrent() && error !== undefined) {
      options = await toToastOptions(error, reason);
    }
  } finally {
    if (isCurrent()) {
      if (options) addToast({ ...options, id, promiseData: undefined });
      else dismissToast(id);
    }
    promiseData.finally?.();
  }
};

export const toastStore = {
  getSnapshot: () => state,

  subscribe: (subscriber: Subscriber) => {
    subscribers.add(subscriber);
    return () => {
      subscribers.delete(subscriber);
    };
  },

  setDefaultDuration: (duration: number) => {
    defaultDuration = duration;
  },

  setDefaultExpanded: (expanded: boolean) => {
    defaultExpanded = expanded;
    setExpanded(expanded);
  },

  setExpanded,
  toggleExpand,
  setActiveGestureToastId,
  setToastHeight,
  addToast,
  dismissToast,
  pauseTimer,
  resumeTimer,

  resetForTests: () => {
    [...timers.keys()].forEach(clearTimer);
    removalTimeouts.forEach((timeout) => clearTimeout(timeout));
    removalTimeouts.clear();
    state = INITIAL_STATE;
    toastCounter = 1;
    defaultDuration = DEFAULT_TOAST_DURATION;
    defaultExpanded = false;
  },
};

const basicToast = (message: string, options?: ToastOptions) =>
  addToast({ message, ...options });

export const toast = Object.assign(basicToast, {
  custom: (jsx: ReactNode, options?: ToastOptions) =>
    addToast({ message: '', jsx, ...options }),

  promise: <T>(
    promiseInput: PromiseInput<T>,
    {
      loading,
      description,
      success,
      error,
      finally: onFinally,
      ...options
    }: PromiseDataInput<T> = {}
  ): PromiseToastResult<T> => {
    const promise =
      typeof promiseInput === 'function' ? promiseInput() : promiseInput;

    const id = addToast({
      ...options,
      message: loading,
      description: typeof description === 'function' ? undefined : description,
      promiseData: { promise, success, error, description, finally: onFinally },
    });

    return { id, unwrap: () => promise };
  },

  dismiss: (id?: number) => {
    if (id !== undefined) dismissToast(id);
    else dismissToasts(state.toasts);
  },
});
