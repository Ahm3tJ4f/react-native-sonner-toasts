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

// The edge of a scaled card that is far from the front edge of the stack.
const farEdge = ({ offset, height, scale }: Slot) =>
  offset + (height! * (1 + scale)) / 2;

describe('layoutStack', () => {
  it('puts the front toast at the edge in full size', () => {
    const [front] = layout([live(2), live(1)], { 1: 80, 2: 50 });

    expect(front).toMatchObject({
      offset: 0,
      scale: 1,
      isVisible: true,
      showsContent: true,
      isClipped: false,
    });
  });

  it('shows the same edge behind the front toast for every height', () => {
    const toasts = [live(3), live(2), live(1)];
    const short = layout(toasts, { 1: 50, 2: 50, 3: 50 }).map(farEdge);
    const mixed = layout(toasts, { 1: 120, 2: 30, 3: 50 }).map(farEdge);

    expect(mixed).toEqual(short);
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

  it('clips a toast that is taller than a toast in front of it', () => {
    const slots = layout([live(3), live(2), live(1)], { 1: 80, 2: 40, 3: 50 });

    expect(slots.map((slot) => slot.isClipped)).toEqual([false, false, true]);
  });

  it('does not clip a toast behind one that is not measured yet', () => {
    const [, second] = layout([live(2), live(1)], { 1: 90 });

    expect(second?.isClipped).toBe(false);
  });

  it('keeps the new front toast clipped until the shorter one is gone', () => {
    const heights = { 1: 80, 2: 50 };

    expect(layout([leaving(2), live(1)], heights)[1]).toMatchObject({
      offset: 0,
      isClipped: true,
    });
    expect(layout([live(1)], heights)[0]?.isClipped).toBe(false);
  });

  it('keeps the place of a leaving toast and closes the gap behind it', () => {
    const heights = { 1: 50, 2: 50, 3: 50 };
    const [, second, third] = layout([live(3), leaving(2), live(1)], heights);

    expect(second?.offset).toBe(GAP);
    expect(third?.offset).toBe(GAP);
  });

  it('uses the next height until the front toast is measured', () => {
    const [front, second] = layout([live(2), live(1)], { 1: 90 });

    expect(front).toMatchObject({ offset: 0, height: undefined });
    expect(second?.offset).toBe(GAP);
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
