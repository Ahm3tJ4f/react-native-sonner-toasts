import { toast, toastStore } from '../store';

const flush = async () => {
  for (let i = 0; i < 10; i++) await Promise.resolve();
};

const getToasts = () => toastStore.getSnapshot().toasts;

describe('toast', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    toastStore.resetForTests();
  });

  afterEach(() => {
    toastStore.resetForTests();
    jest.useRealTimers();
  });

  describe('toast.dismiss', () => {
    it('lets onDismiss show the same toast again', () => {
      const id = toast('One', {
        onDismiss: () => toast('Are you sure?', { id }),
      });
      toast.dismiss(id);

      jest.advanceTimersByTime(200);
      expect(getToasts().map((t) => t.title)).toEqual(['Are you sure?']);
    });

    it('closes all toasts in one update', () => {
      toast('One');
      toast('Two');
      toast('Three');

      const subscriber = jest.fn();
      const unsubscribe = toastStore.subscribe(subscriber);
      toast.dismiss();
      expect(subscriber).toHaveBeenCalledTimes(1);
      expect(getToasts().every((t) => t.removed)).toBe(true);

      jest.advanceTimersByTime(200);
      expect(subscriber).toHaveBeenCalledTimes(2);
      expect(getToasts()).toHaveLength(0);
      unsubscribe();
    });

    it('calls onDismiss once for each toast', () => {
      const onDismiss = jest.fn();
      const id = toast('One', { onDismiss });
      toast('Two', { onDismiss });

      toast.dismiss(id);
      toast.dismiss();
      expect(onDismiss).toHaveBeenCalledTimes(2);
    });

    it('keeps a toast that comes back during the exit animation', () => {
      toast('One', { id: 1 });
      toast('Two', { id: 2 });
      toast.dismiss();
      toast('One again', { id: 1 });

      jest.advanceTimersByTime(200);
      expect(getToasts().map((t) => t.title)).toEqual(['One again']);
    });
  });

  describe('toast.promise', () => {
    it('keeps the duration for the settled toast', async () => {
      toast.promise(Promise.resolve(), {
        loading: 'Loading…',
        success: 'Done',
        duration: Infinity,
      });
      await flush();
      expect(getToasts()[0]?.title).toBe('Done');

      jest.advanceTimersByTime(60 * 1000);
      expect(getToasts()[0]?.removed).toBe(false);
    });

    it('does not bring back a toast that closed during an async message', async () => {
      let finish!: (message: string) => void;
      const { id } = toast.promise(Promise.resolve(), {
        loading: 'Loading…',
        success: () => new Promise<string>((resolve) => (finish = resolve)),
      });
      await flush();
      toast.dismiss(id);
      jest.advanceTimersByTime(200);

      finish('Too late');
      await flush();
      expect(getToasts()).toHaveLength(0);
    });

    it('ignores an old promise when the toast has a newer one', async () => {
      let resolveOld!: () => void;
      const old = new Promise<void>((resolve) => (resolveOld = resolve));
      toast.promise(old, { id: 1, loading: 'Old', success: 'Old done' });
      toast.promise(new Promise(() => {}), { id: 1, loading: 'New' });

      resolveOld();
      await flush();
      expect(getToasts().map((t) => t.title)).toEqual(['New']);
    });

    it('handles the promise once when the loading toast is updated', async () => {
      const onFinally = jest.fn();
      const { id } = toast.promise(Promise.resolve(), {
        loading: '1%',
        success: 'Done',
        finally: onFinally,
      });
      toast('2%', { id });
      await flush();

      expect(getToasts()[0]?.title).toBe('Done');
      expect(onFinally).toHaveBeenCalledTimes(1);
    });

    it('does not put its own options in the toast state', () => {
      toast.promise(new Promise(() => {}), {
        loading: 'Loading…',
        success: 'Done',
        error: 'Failed',
        finally: () => {},
      });

      const state = getToasts()[0];
      expect(state).not.toHaveProperty('success');
      expect(state).not.toHaveProperty('error');
      expect(state).not.toHaveProperty('finally');
    });
  });
});
