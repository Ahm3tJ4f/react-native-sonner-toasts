import { useImperativeHandle, useState, type Ref } from 'react';
import {
  Animated,
  Dimensions,
  Platform,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from 'react-native';
import { act, renderHook } from '@testing-library/react-native';
import { useSwipe } from '../swipe';
import type { SwipeDirection } from '../types';

const { width, height } = Dimensions.get('window');
// The scroll offset of a toast in its place.
const MIDDLE = 2000;
const TRAVEL = { left: width, up: height / 5 };

const setup = async ({
  enabled = true,
  direction = 'left',
}: { enabled?: boolean; direction?: SwipeDirection } = {}) => {
  const onTouchStart = jest.fn();
  const onTouchEnd = jest.fn();
  const onDismiss = jest.fn();
  const scrollTo = jest.fn();

  const { result } = await renderHook(() => {
    const [isOpen, setOpen] = useState(true);
    const swipe = useSwipe({
      enabled,
      direction,
      isOpen,
      onTouchStart,
      onTouchEnd,
      onDismiss: () => {
        onDismiss();
        setOpen(false);
      },
    });
    useImperativeHandle(swipe.scrollViewProps.ref as Ref<unknown>, () => ({
      scrollTo,
    }));
    return { ...swipe, setOpen };
  });

  // `scrolled` is the distance from the middle.
  const scrollEvent = (scrolled: number, velocity = 0) => {
    const point = (value: number) =>
      direction === 'left' ? { x: value, y: 0 } : { x: 0, y: value };

    return {
      nativeEvent: {
        contentOffset: point(MIDDLE + scrolled),
        velocity: point(velocity),
      },
    } as NativeSyntheticEvent<NativeScrollEvent>;
  };

  return {
    onTouchStart,
    onTouchEnd,
    onDismiss,
    scrollTo,
    scrollEvent,
    result,
    release: (scrolled: number, velocity?: number) =>
      act(() =>
        result.current.scrollViewProps.onScrollEndDrag(
          scrollEvent(scrolled, velocity)
        )
      ),
    stop: (scrolled: number) =>
      act(() =>
        result.current.scrollViewProps.onMomentumScrollEnd(
          scrollEvent(scrolled)
        )
      ),
  };
};

describe('useSwipe', () => {
  beforeEach(() => {
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
    jest.restoreAllMocks();
  });

  it.each([
    ['left', { x: MIDDLE, y: 0 }],
    ['up', { x: 0, y: MIDDLE }],
  ] as const)(
    'starts in the middle and snaps to both sides (%s)',
    async (direction, middle) => {
      const { result } = await setup({ direction });
      const { contentOffset, snapToOffsets, horizontal } =
        result.current.scrollViewProps;

      expect(horizontal).toBe(direction === 'left');
      expect(contentOffset).toEqual(middle);
      expect(snapToOffsets).toEqual([
        MIDDLE - TRAVEL[direction],
        MIDDLE,
        MIDDLE + TRAVEL[direction],
      ]);
    }
  );

  it.each([
    ['left', 41],
    ['left', -41],
    ['up', 17],
    ['up', -17],
  ] as const)(
    'dismisses after a slow drag past the limit (%s, %i)',
    async (direction, scrolled) => {
      const swipe = await setup({ direction });
      await swipe.release(scrolled);

      expect(swipe.onDismiss).toHaveBeenCalledTimes(1);
      expect(swipe.onTouchEnd).not.toHaveBeenCalled();
      expect(swipe.result.current.isSwipedAway).toBe(true);
      // The ScrollView alone would go back to the middle.
      expect(swipe.scrollTo).toHaveBeenCalledWith({
        [direction === 'left' ? 'x' : 'y']:
          MIDDLE + Math.sign(scrolled) * TRAVEL[direction],
      });
    }
  );

  it.each([
    ['left', 39],
    ['up', 15],
  ] as const)(
    'keeps the toast after a short slow drag (%s, %i)',
    async (direction, scrolled) => {
      const swipe = await setup({ direction });
      await swipe.release(scrolled);
      await swipe.stop(0);

      expect(swipe.onDismiss).not.toHaveBeenCalled();
      expect(swipe.onTouchEnd).toHaveBeenCalledTimes(1);
      expect(swipe.result.current.isSwipedAway).toBe(false);
    }
  );

  // iOS gives the speed of the scroll, Android the speed of the finger.
  describe.each([
    ['ios', 1],
    ['android', -1],
  ] as const)('on %s', (os, sign) => {
    beforeEach(() => {
      jest.replaceProperty(Platform, 'OS', os);
    });

    it.each([
      ['left', 10],
      ['left', -10],
      ['up', 10],
      ['up', -10],
    ] as const)(
      'dismisses after a short flick (%s, %i)',
      async (direction, scrolled) => {
        const swipe = await setup({ direction });
        await swipe.release(scrolled, Math.sign(scrolled) * sign);

        expect(swipe.onDismiss).toHaveBeenCalledTimes(1);
        // The flick already scrolls the toast away.
        expect(swipe.scrollTo).not.toHaveBeenCalled();
      }
    );

    it('keeps the toast when a flick goes back to the middle', async () => {
      const swipe = await setup();
      await swipe.release(100, -sign);

      expect(swipe.onDismiss).not.toHaveBeenCalled();
      expect(swipe.onTouchEnd).toHaveBeenCalledTimes(1);
    });
  });

  it.each([
    ['left', 100],
    ['left', -100],
    ['up', 100],
    ['up', -100],
  ] as const)(
    'moves the toast on in the direction of the swipe (%s, %i)',
    async (direction, scrolled) => {
      const timing = jest.spyOn(Animated, 'timing');
      const swipe = await setup({ direction });
      await swipe.release(scrolled);

      // A toast moves against the scroll offset.
      const toValue = -Math.sign(scrolled) * TRAVEL[direction];
      expect(timing).toHaveBeenLastCalledWith(
        expect.anything(),
        expect.objectContaining({ toValue })
      );
    }
  );

  it('dismisses when the scroll takes the toast away', async () => {
    const swipe = await setup();
    await swipe.stop(TRAVEL.left);

    expect(swipe.onDismiss).toHaveBeenCalledTimes(1);
  });

  it('dismisses one time only', async () => {
    const swipe = await setup();
    const { onScrollEndDrag, onMomentumScrollEnd } =
      swipe.result.current.scrollViewProps;

    // In a busy app, both events come before the next render.
    await act(() => {
      onScrollEndDrag(swipe.scrollEvent(100));
      onMomentumScrollEnd(swipe.scrollEvent(TRAVEL.left));
    });
    expect(swipe.onDismiss).toHaveBeenCalledTimes(1);
  });

  it.each([
    ['android', 1],
    ['ios', 0],
  ] as const)(
    'on %s, a drag without an end stops %i time',
    async (os, times) => {
      jest.replaceProperty(Platform, 'OS', os);
      const swipe = await setup();
      await act(() => {
        swipe.result.current.scrollViewProps.onScrollBeginDrag();
        jest.advanceTimersByTime(10_000);
      });

      expect(swipe.onTouchStart).toHaveBeenCalledTimes(1);
      expect(swipe.onTouchEnd).toHaveBeenCalledTimes(times);
      expect(swipe.scrollTo).toHaveBeenCalledTimes(times);
    }
  );

  it('does not stop a drag that has ended', async () => {
    jest.replaceProperty(Platform, 'OS', 'android');
    const swipe = await setup();
    await act(() => swipe.result.current.scrollViewProps.onScrollBeginDrag());
    await swipe.release(10);
    await act(() => jest.advanceTimersByTime(10_000));

    expect(swipe.onTouchEnd).toHaveBeenCalledTimes(1);
    expect(swipe.scrollTo).not.toHaveBeenCalled();
  });

  it('comes back to its place when the toast opens again', async () => {
    const swipe = await setup();
    await swipe.release(100);
    expect(swipe.result.current.isSwipedAway).toBe(true);

    const timing = jest.spyOn(Animated, 'timing');
    await act(() => swipe.result.current.setOpen(true));
    expect(swipe.result.current.isSwipedAway).toBe(false);
    expect(swipe.scrollTo).toHaveBeenLastCalledWith({ x: MIDDLE });
    expect(timing).toHaveBeenLastCalledWith(
      expect.anything(),
      expect.objectContaining({ toValue: 0 })
    );
  });

  it('does not scroll when it is disabled', async () => {
    const { result } = await setup({ enabled: false });
    expect(result.current.scrollViewProps.scrollEnabled).toBe(false);
  });
});
