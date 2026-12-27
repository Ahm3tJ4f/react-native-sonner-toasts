// React Native has this function, but its types do not.
declare const performance: { now: () => number };

// Milliseconds with decimals.
export const now = () => performance.now();
