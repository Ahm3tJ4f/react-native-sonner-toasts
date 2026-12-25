import type { ToastState } from './types';

const STACK_SCALE_STEP = 0.05;
const ESTIMATED_TOAST_HEIGHT = 50;

export const computeTarget = ({
  index,
  isExpanded,
  toasts,
  heights,
  gap,
}: {
  index: number;
  toasts: ToastState[];
  heights: Record<number, number>;
  isExpanded: boolean;
  gap: number;
}) => {
  const toast = toasts[index];
  const liveIndex = toasts.slice(0, index).filter((t) => !t.removed).length;
  const effIndex = toast?.removed ? index : liveIndex;

  const ownHeight = heights[toast?.id ?? -1] ?? ESTIMATED_TOAST_HEIGHT;

  if (effIndex === 0) {
    return {
      scale: 1,
      height: ownHeight,
      offset: 0,
      opacity: 1,
      liveIndex: effIndex,
    };
  }

  if (!isExpanded) {
    const firstLive = toasts.find((t) => !t.removed);
    const secondLive = toasts.filter((t) => !t.removed)[1];
    const frontHeight =
      heights[firstLive?.id || -1] ||
      heights[secondLive?.id || -1] ||
      ESTIMATED_TOAST_HEIGHT;

    return {
      height: frontHeight,
      offset: gap * effIndex,
      opacity: 0,
      scale: 1 - STACK_SCALE_STEP * effIndex,
      liveIndex: effIndex,
    };
  }

  const sum = toasts.slice(0, index).reduce((prev, curr) => {
    if (curr.removed) return prev;
    return prev + (heights[curr.id] ?? ESTIMATED_TOAST_HEIGHT);
  }, 0);

  return {
    offset: sum + gap * effIndex,
    height: ownHeight,
    opacity: 1,
    scale: 1,
    liveIndex: effIndex,
  };
};
