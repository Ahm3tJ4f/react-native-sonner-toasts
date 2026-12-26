import type { State, ToastState } from './types';

export const ESTIMATED_TOAST_HEIGHT = 50;
const STACK_SCALE_STEP = 0.05;

export type Slot = {
  toast: ToastState;
  // Undefined until the toast is measured.
  height: number | undefined;
  // A collapsed toast looks as high as the front one.
  visibleHeight: number;
  // Distance from the front edge of the stack.
  offset: number;
  scale: number;
  isVisible: boolean;
  showsContent: boolean;
  // How far the toasts behind this one stick out. It is 0, except for the front
  // toast of a collapsed stack.
  peekHeight: number;
};

// Gives each toast its place. The front toast is first.
export const layoutStack = (
  { toasts, toastHeights, isExpanded }: State,
  gap: number,
  visibleToasts: number
): Slot[] => {
  // The height of the front toast. It has no height before it is measured, and
  // there is no front toast when all of them leave. Then the first known height
  // is the best guess.
  const liveToasts = toasts.filter((toast) => !toast.removed);
  const frontHeight =
    [...liveToasts, ...toasts]
      .map((toast) => toastHeights[toast.id])
      .find((height) => height !== undefined) ?? ESTIMATED_TOAST_HEIGHT;

  const slots: Slot[] = [];
  let liveCount = 0;
  let liveHeight = 0;

  toasts.forEach((toast, position) => {
    // A leaving toast keeps its place. The others close the gap.
    const index = toast.removed ? position : liveCount;
    if (index > visibleToasts) return;

    const height = toastHeights[toast.id];
    const ownHeight = height ?? ESTIMATED_TOAST_HEIGHT;
    const isFlat = isExpanded || index === 0;
    const scale = isFlat ? 1 : 1 - STACK_SCALE_STEP * index;
    // A toast shrinks to its front edge, because its `transformOrigin` is there.
    // This moves it to the middle of the front toast.
    const scaleOffset = (frontHeight * (1 - scale)) / 2;

    slots.push({
      toast,
      height,
      visibleHeight: isFlat ? ownHeight : frontHeight,
      offset: gap * index + (isFlat ? liveHeight : scaleOffset),
      scale,
      isVisible: index < visibleToasts,
      showsContent: isFlat,
      peekHeight: 0,
    });

    if (toast.removed) return;
    liveCount += 1;
    liveHeight += ownHeight;
  });

  const front = slots.find((slot) => !slot.toast.removed);
  const last = slots.filter((slot) => slot.isVisible).pop();
  if (front && last && !last.showsContent) {
    const lastEdge = last.offset + last.visibleHeight * last.scale;
    front.peekHeight = Math.max(0, lastEdge - front.visibleHeight);
  }
  return slots;
};
