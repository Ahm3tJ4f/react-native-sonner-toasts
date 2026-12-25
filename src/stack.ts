import type { State, ToastState } from './types';

export const ESTIMATED_TOAST_HEIGHT = 50;
const STACK_SCALE_STEP = 0.05;

export type Slot = {
  toast: ToastState;
  // Undefined until the toast is measured.
  height: number | undefined;
  // Distance from the front edge of the stack.
  offset: number;
  scale: number;
  isVisible: boolean;
  showsContent: boolean;
  // A shorter toast is in front, so this one must not show below it.
  isClipped: boolean;
};

// Gives each toast its place. The front toast is first.
export const layoutStack = (
  { toasts, toastHeights, isExpanded }: State,
  gap: number,
  visibleToasts: number
): Slot[] => {
  const [front, second] = toasts.filter((toast) => !toast.removed);
  const frontHeight =
    (front && toastHeights[front.id]) ??
    (second && toastHeights[second.id]) ??
    ESTIMATED_TOAST_HEIGHT;

  const slots: Slot[] = [];
  let liveCount = 0;
  let liveHeight = 0;
  let shortestHeight = Infinity;

  toasts.forEach((toast, position) => {
    // A leaving toast keeps its place. The others close the gap.
    const index = toast.removed ? position : liveCount;
    if (index > visibleToasts) return;

    const height = toastHeights[toast.id];
    const ownHeight = height ?? ESTIMATED_TOAST_HEIGHT;
    const isFlat = isExpanded || index === 0;
    const scale = isFlat ? 1 : 1 - STACK_SCALE_STEP * index;
    // Collapsed toasts show the same edge, whatever their own height is.
    const edgeShift = ((frontHeight - ownHeight) * (1 + scale)) / 2;

    slots.push({
      toast,
      height,
      offset: gap * index + (isFlat ? liveHeight : edgeShift),
      scale,
      isVisible: index < visibleToasts,
      showsContent: isFlat,
      isClipped: ownHeight > shortestHeight,
    });

    // A toast without a height is still invisible, so it hides nothing.
    if (height !== undefined) shortestHeight = Math.min(shortestHeight, height);
    if (toast.removed) return;
    liveCount += 1;
    liveHeight += ownHeight;
  });

  return slots;
};
