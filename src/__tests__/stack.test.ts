import { layoutStack, type Slot } from '../stack';
import type { ToastState } from '../types';

const GAP = 10;

const live = (id: number): ToastState => ({ id, title: '', removed: false });
const leaving = (id: number): ToastState => ({ ...live(id), removed: true });

const layout = (
  toasts: ToastState[],
  toastHeights: Record<number, number>,
  isExpanded = false
) => layoutStack({ toasts, toastHeights, isExpanded }, GAP, 3);

// The edge that is visible behind the front toast.
const backEdge = ({ offset, visibleHeight, scale }: Slot) =>
  offset + visibleHeight * scale;

describe('layoutStack', () => {
  it('puts the front toast at the edge in full size', () => {
    const [front] = layout([live(2), live(1)], { 1: 80, 2: 50 });

    expect(front).toMatchObject({
      offset: 0,
      scale: 1,
      isVisible: true,
      showsContent: true,
    });
  });

  it('shows the same edge behind the front toast for every height', () => {
    const toasts = [live(3), live(2), live(1)];
    const short = layout(toasts, { 1: 50, 2: 50, 3: 50 }).map(backEdge);
    const mixed = layout(toasts, { 1: 120, 2: 30, 3: 50 }).map(backEdge);

    expect(mixed).toEqual(short);
  });

  it('makes every collapsed toast as high as the front one', () => {
    const toasts = [live(3), live(2), live(1)];
    const heights = { 1: 120, 2: 30, 3: 50 };
    const visibleHeights = (isExpanded: boolean) =>
      layout(toasts, heights, isExpanded).map((slot) => slot.visibleHeight);

    expect(visibleHeights(false)).toEqual([50, 50, 50]);
    expect(visibleHeights(true)).toEqual([50, 30, 120]);
  });

  it('does not move a collapsed toast when its own height changes', () => {
    const toasts = [live(2), live(1)];
    const [, before] = layout(toasts, { 1: 50, 2: 60 });
    const [, after] = layout(toasts, { 1: 200, 2: 60 });

    expect(after).toEqual({ ...before, height: 200 });
  });

  it('tells the front toast how far the others stick out', () => {
    // Toast 1 is hidden behind the three visible ones.
    const toasts = [leaving(5), live(4), live(3), live(2), live(1)];
    const heights = { 1: 50, 2: 120, 3: 30, 4: 50, 5: 80 };
    const peekHeights = (isExpanded: boolean) =>
      layout(toasts, heights, isExpanded).map((slot) => slot.peekHeight);
    const lastEdge = backEdge(layout(toasts, heights)[3]!);

    expect(lastEdge).toBeGreaterThan(50);
    expect(peekHeights(false)).toEqual([0, lastEdge - 50, 0, 0, 0]);
    expect(peekHeights(true)).toEqual([0, 0, 0, 0, 0]);
    // The edges are hidden behind a very tall front toast.
    expect(layout(toasts, { ...heights, 4: 900 })[1]?.peekHeight).toBe(0);
  });

  it('places the toasts one after the other when expanded', () => {
    const slots = layout(
      [live(3), live(2), live(1)],
      { 1: 40, 2: 80, 3: 60 },
      true
    );

    expect(slots.map((slot) => slot.offset)).toEqual([0, 70, 160]);
    expect(slots.every((slot) => slot.scale === 1 && slot.showsContent)).toBe(
      true
    );
  });

  it('keeps the place of a leaving toast and closes the gap behind it', () => {
    const heights = { 1: 50, 2: 50, 3: 50 };
    const [, second, third] = layout([live(3), leaving(2), live(1)], heights);
    const [, next] = layout([live(3), live(1)], heights);

    expect(third).toEqual(next);
    expect(second).toMatchObject({ offset: next!.offset, scale: next!.scale });
  });

  it('keeps the visible height when all toasts leave', () => {
    const heights = { 1: 90, 2: 70 };
    const visibleHeights = (toasts: ToastState[]) =>
      layout(toasts, heights).map((slot) => slot.visibleHeight);

    expect(visibleHeights([live(2), live(1)])).toEqual([70, 70]);
    expect(visibleHeights([leaving(2), leaving(1)])).toEqual([70, 70]);
    // The new front toast is not measured yet.
    expect(visibleHeights([live(3), leaving(2)])[1]).toBe(70);
  });

  it('uses the next height until the front toast is measured', () => {
    const [front, second] = layout([live(2), live(1)], { 1: 90 });

    expect(front).toMatchObject({ offset: 0, height: undefined });
    expect(second?.visibleHeight).toBe(90);
  });

  it('keeps one hidden toast ready and skips the others', () => {
    const toasts = Array.from({ length: 10 }, (_, i) => live(10 - i));
    const slots = layout(toasts, {});

    expect(slots.map((slot) => slot.toast.id)).toEqual([10, 9, 8, 7]);
    expect(slots.map((slot) => slot.isVisible)).toEqual([
      true,
      true,
      true,
      false,
    ]);
  });
});
