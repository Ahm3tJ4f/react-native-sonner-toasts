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
  });
});
