import {
  Animated,
  PanResponder,
  Platform,
  type GestureResponderEvent,
  type PanResponderCallbacks,
  type PanResponderGestureState,
} from 'react-native';
import { act, renderHook } from '@testing-library/react-native';
import { useSwipe } from '../swipe';
import type { SwipeDirection } from '../types';

const event = {} as GestureResponderEvent;
const moved = (dx: number, dy: number) =>
  ({ dx, dy }) as PanResponderGestureState;

const setup = async (
  options: { enabled?: boolean; direction?: SwipeDirection } = {}
) => {
  const create = jest.spyOn(PanResponder, 'create');
  const callbacks = {
    onTouchStart: jest.fn(),
    onTouchEnd: jest.fn(),
    onTap: jest.fn(),
    onDismiss: jest.fn(),
  };
  const { rerender } = await renderHook(
    ({ isOpen }: { isOpen: boolean }) =>
      useSwipe({
        enabled: true,
        direction: 'left',
        isOpen,
        ...callbacks,
        ...options,
      }),
    { initialProps: { isOpen: true } }
  );
  const responder = create.mock.calls[0]![0] as Required<PanResponderCallbacks>;

  const drag = (dx: number, dy: number) =>
    act(() => {
      responder.onPanResponderGrant(event, moved(0, 0));
      responder.onPanResponderMove(event, moved(dx / 2, dy / 2));
      responder.onPanResponderMove(event, moved(dx, dy));
    });
  const release = (dx: number, dy: number) =>
    act(() => {
      responder.onPanResponderRelease(event, moved(dx, dy));
      jest.advanceTimersByTime(1000);
    });

  return { ...callbacks, responder, drag, release, rerender };
};

describe('useSwipe', () => {
  beforeEach(() => {
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
    jest.restoreAllMocks();
  });

  it('holds the toast during a touch', async () => {
    const swipe = await setup();
    await swipe.drag(20, 0);
    expect(swipe.onTouchStart).toHaveBeenCalledTimes(1);
    expect(swipe.onTouchEnd).not.toHaveBeenCalled();

    await swipe.release(20, 0);
    expect(swipe.onTouchEnd).toHaveBeenCalledTimes(1);
    expect(swipe.onDismiss).not.toHaveBeenCalled();
  });

  it.each([100, -100])('dismisses after a swipe of %i', async (distance) => {
    const swipe = await setup();
    await swipe.drag(distance, 0);
    await swipe.release(distance, 0);

    expect(swipe.onDismiss).toHaveBeenCalledTimes(1);
    expect(swipe.onTouchEnd).not.toHaveBeenCalled();
    expect(swipe.onTap).not.toHaveBeenCalled();
  });

  it('comes back to its place when the toast opens again', async () => {
    const swipe = await setup();
    await swipe.drag(100, 0);
    await swipe.release(100, 0);

    const timing = jest.spyOn(Animated, 'timing');
    await swipe.rerender({ isOpen: false });
    expect(timing).not.toHaveBeenCalled();

    await swipe.rerender({ isOpen: true });
    expect(timing).toHaveBeenCalledTimes(1);
    expect(timing.mock.calls[0]![1]).toMatchObject({ toValue: 0 });
  });

  it('dismisses with a vertical swipe in the up direction', async () => {
    const swipe = await setup({ direction: 'up' });
    await swipe.drag(0, -40);
    await swipe.release(0, -40);

    expect(swipe.onDismiss).toHaveBeenCalledTimes(1);
  });

  it('does not dismiss when it is disabled', async () => {
    const swipe = await setup({ enabled: false });
    await swipe.drag(100, 0);
    await swipe.release(100, 0);

    expect(swipe.onDismiss).not.toHaveBeenCalled();
    expect(swipe.onTouchEnd).toHaveBeenCalledTimes(1);
  });

  it('sees a touch without movement as a tap', async () => {
    const swipe = await setup();
    await swipe.drag(2, 2);
    await swipe.release(2, 2);

    expect(swipe.onTap).toHaveBeenCalledTimes(1);
  });

  it('does not see a vertical drag as a tap or a swipe', async () => {
    const swipe = await setup();
    await swipe.drag(0, 100);
    await swipe.release(0, 100);

    expect(swipe.onTap).not.toHaveBeenCalled();
    expect(swipe.onDismiss).not.toHaveBeenCalled();
  });

  it('does not see a swipe that comes back as a tap', async () => {
    const swipe = await setup();
    await swipe.drag(30, 0);
    await swipe.release(2, 0);

    expect(swipe.onTap).not.toHaveBeenCalled();
    expect(swipe.onDismiss).not.toHaveBeenCalled();
  });

  it('gives the touch away only before a swipe starts', async () => {
    const swipe = await setup();
    const canTakeTouch = () =>
      swipe.responder.onPanResponderTerminationRequest(event, moved(0, 0));

    await swipe.drag(0, 100);
    expect(canTakeTouch()).toBe(true);
    await swipe.drag(100, 0);
    expect(canTakeTouch()).toBe(false);
  });

  it('resumes the toast when another view takes the touch', async () => {
    const swipe = await setup();
    await swipe.drag(100, 0);
    await act(() => {
      swipe.responder.onPanResponderTerminate(event, moved(100, 0));
      jest.advanceTimersByTime(1000);
    });

    expect(swipe.onTouchEnd).toHaveBeenCalledTimes(1);
    expect(swipe.onDismiss).not.toHaveBeenCalled();
  });

  it.each([
    ['ios', 0],
    ['android', 1],
  ] as const)(
    'on %s, a diagonal swipe dismisses %i time',
    async (os, times) => {
      jest.replaceProperty(Platform, 'OS', os);
      const swipe = await setup();
      await swipe.drag(100, 100);
      await swipe.release(100, 100);

      expect(swipe.onDismiss).toHaveBeenCalledTimes(times);
    }
  );
});
