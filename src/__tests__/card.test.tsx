import { useEffect } from 'react';
import { Animated, StyleSheet, Text, type ViewStyle } from 'react-native';
import { act, render, screen } from '@testing-library/react-native';
import { Card } from '../card';
import type { ToastPosition } from '../types';

type Node = { props: Record<string, unknown> };
type FlatStyle = Record<string, any>;
type Options = { frontEdge?: ToastPosition; style?: ViewStyle };

const STYLE: ViewStyle = { padding: 10, backgroundColor: 'red' };

const styleOf = (node: Node): FlatStyle =>
  StyleSheet.flatten(node.props.style as ViewStyle) ?? {};

// The sum of all moves in the transform.
const moveOf = ({ transform = [] }: FlatStyle) =>
  transform.reduce(
    (sum: number, step: { translateY: number }) => sum + step.translateY,
    0
  );

const setup = async (
  height: number | undefined,
  visibleHeight: number,
  { frontEdge = 'top', style = STYLE }: Options = {}
) => {
  const onMount = jest.fn();
  const onLayout = jest.fn();
  const Content = () => {
    useEffect(onMount, []);
    return <Text>Content</Text>;
  };
  const element = (ownHeight: number | undefined, shownHeight: number) => (
    <Card
      style={style}
      contentStyle={{ margin: 8 }}
      height={ownHeight}
      visibleHeight={shownHeight}
      frontEdge={frontEdge}
      backSlop={0}
      onPress={jest.fn()}
      onLayout={onLayout}
    >
      <Content />
    </Card>
  );
  const { rerender } = await render(element(height, visibleHeight));
  const content = screen.getByText('Content').parent!;
  const card = content.parent!;
  const window = card.parent!;

  return {
    onMount,
    onLayout,
    content: () => styleOf(content),
    card: () => styleOf(card),
    window: () => styleOf(window),
    // The windows of the two halves.
    halfWindows: () =>
      window.parent!.children.slice(0, 2).map((node) => styleOf(node as Node)),
    // The views with the background: the card, or its two halves.
    painted: () =>
      screen.container
        .queryAll((node) => styleOf(node).backgroundColor === 'red')
        .map(styleOf),
    resize: (ownHeight: number, shownHeight: number) =>
      rerender(element(ownHeight, shownHeight)),
    measure: (layout: { x: number; width: number }) =>
      act(() => (card.props as any).onLayout({ nativeEvent: { layout } })),
    finishAnimation: () => act(() => jest.advanceTimersByTime(1000)),
  };
};

describe('Card', () => {
  beforeEach(() => {
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
    jest.restoreAllMocks();
  });

  it.each([
    ['is not measured', undefined],
    ['shows its own height', 100],
  ])('draws itself when it %s', async (_, height) => {
    const card = await setup(height, 100);

    expect(card.painted()).toEqual([STYLE]);
    expect(card.content()).toEqual({ margin: 8 });
    expect(card.window()).not.toHaveProperty('overflow');
  });

  it.each(['top', 'bottom'] as const)(
    'is as high as the visible height, front edge %s',
    async (frontEdge) => {
      const card = await setup(100, 60, { frontEdge });
      const [frontWindow, backWindow] = card.halfWindows();
      const [front, back] = card.painted();
      const direction = frontEdge === 'top' ? 1 : -1;

      // The windows meet in the middle.
      expect(frontWindow![frontEdge] + frontWindow!.height).toBeCloseTo(30, 1);
      expect(backWindow![frontEdge]).toBeCloseTo(30, 1);

      expect(card.painted()).toHaveLength(2);
      expect(frontWindow![frontEdge] + front![frontEdge]).toBeCloseTo(0, 1);
      const backEdge =
        backWindow![frontEdge] +
        back![frontEdge] +
        back!.height +
        direction * moveOf(back!);
      expect(backEdge).toBeCloseTo(60, 1);
    }
  );

  it('has halves with the place and the width of the card', async () => {
    const style: ViewStyle = { ...STYLE, margin: 5, marginBottom: 7 };
    const top = await setup(100, 60, { frontEdge: 'top', style });
    // The window around the card starts 160 before it.
    await top.measure({ x: 165, width: 300 });

    expect(top.onLayout).toHaveBeenCalledTimes(1);
    expect(top.halfWindows()[0]?.top).toBeCloseTo(-155, 1);
    top.halfWindows().forEach((window) => {
      expect(window).toMatchObject({ left: -155, width: 620 });
    });
    top.painted().forEach((half) => {
      expect(half).toMatchObject({ left: 160, width: 300 });
    });

    const bottom = await setup(100, 60, { frontEdge: 'bottom', style });
    expect(bottom.halfWindows()[0]?.bottom).toBeCloseTo(-153, 1);
  });

  it.each([
    ['top', -40, { marginTop: 0, paddingTop: 0 }],
    ['bottom', 40, { marginBottom: 0, paddingBottom: 0 }],
  ] as const)(
    'moves a taller content with the back edge, front edge %s',
    async (frontEdge, move, noSpace) => {
      const card = await setup(100, 60, { frontEdge });

      expect(moveOf(card.content())).toBe(move);
      // The window cuts the content only at the front edge.
      expect(card.window()).toMatchObject({
        overflow: 'hidden',
        margin: -160,
        padding: 160,
        ...noSpace,
      });
    }
  );

  it('does not move or cut a shorter content', async () => {
    const card = await setup(60, 100);

    expect(moveOf(card.content())).toBeCloseTo(0);
    expect(card.window()).not.toHaveProperty('overflow');
  });

  it('animates from the old height to the new one', async () => {
    const card = await setup(100, 100);
    const timing = jest.spyOn(Animated, 'timing');
    await card.resize(100, 60);

    expect(moveOf(card.painted()[1]!)).toBe(100);
    expect(timing).toHaveBeenCalledTimes(1);
    expect(timing).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({ toValue: 60, useNativeDriver: true })
    );
  });

  it('draws itself again after it gets its own height back', async () => {
    const card = await setup(100, 60);
    await card.finishAnimation();
    expect(card.painted()).toHaveLength(2);

    await card.resize(100, 100);
    // The animation still needs the halves.
    expect(card.painted()).toHaveLength(2);
    await card.finishAnimation();
    expect(card.painted()).toEqual([STYLE]);
    expect(card.content()).toEqual({ margin: 8 });
  });

  it('keeps the halves when a new animation stops the old one', async () => {
    const card = await setup(100, 60);
    await card.resize(100, 100);
    await card.resize(100, 60);
    await card.finishAnimation();

    expect(card.painted()).toHaveLength(2);
  });

  it('makes the halves large enough for every height on the way', async () => {
    const card = await setup(50, 50);
    const heights = () => card.painted().map((style) => style.height);

    await card.resize(50, 120);
    expect(heights()).toEqual([120, 120]);
    await card.resize(50, 80);
    expect(heights()).toEqual([120, 120]);
  });

  it('does not draw the halves again for a new visible height', async () => {
    const card = await setup(100, 60);
    const draw = jest.spyOn(Animated, 'multiply');
    await card.resize(100, 100);
    await card.resize(100, 60);
    await card.finishAnimation();

    expect(card.painted()).toHaveLength(2);
    expect(draw).not.toHaveBeenCalled();
  });

  it('does not mount the content again', async () => {
    const card = await setup(50, 50);
    await card.resize(50, 120);
    await card.resize(50, 50);
    await card.finishAnimation();

    expect(card.onMount).toHaveBeenCalledTimes(1);
  });

  it('gives the paint to the halves and keeps the layout', async () => {
    const paint: ViewStyle = {
      backgroundColor: 'red',
      borderBottomColor: 'blue',
      outlineWidth: 2,
      boxShadow: '0 4px 12px black',
      elevation: 4,
    };
    const shape: ViewStyle = {
      borderWidth: 1,
      borderStartWidth: 6,
      direction: 'rtl',
      opacity: 0.8,
    };
    const layout: ViewStyle = { padding: 10, overflow: 'hidden' };
    const card = await setup(100, 60, {
      style: { ...paint, ...shape, ...layout },
    });

    expect(card.card()).toEqual({
      ...shape,
      ...layout,
      borderColor: 'transparent',
    });
    card.painted().forEach((half) => {
      expect(half).toMatchObject({ ...paint, ...shape });
      expect(half).not.toHaveProperty('padding');
      expect(half).not.toHaveProperty('overflow');
    });
  });

  it('has corners that end before the seam', async () => {
    const card = await setup(60, 100, {
      style: { ...STYLE, borderRadius: 999, borderTopLeftRadius: 8 },
    });
    const half = () => card.painted()[0];

    // The card can still be 60 high.
    expect(half()).toMatchObject({ borderRadius: 30, borderTopLeftRadius: 8 });
    await card.finishAnimation();
    expect(half()).toMatchObject({ borderRadius: 50, borderTopLeftRadius: 8 });
    await card.resize(60, 80);
    expect(half()).toMatchObject({ borderRadius: 40, borderTopLeftRadius: 8 });
  });

  it.each<[string, ViewStyle, number]>([
    ['normal corners', { borderRadius: 30 }, 100],
    ['very round corners', { borderRadius: 31 }, 60],
    ['corners in percent', { borderTopLeftRadius: '20%' }, 60],
    [
      'a gradient',
      { experimental_backgroundImage: 'linear-gradient(red, blue)' },
      60,
    ],
  ])(
    'has halves with the right height at rest for %s',
    async (_, style, halfHeight) => {
      const card = await setup(100, 60, { style: { ...STYLE, ...style } });
      const heights = () => card.painted().map((half) => half.height);

      expect(heights()).toEqual([100, 100]);
      await card.finishAnimation();
      expect(heights()).toEqual([halfHeight, halfHeight]);
      await card.resize(100, 100);
      expect(heights()).toEqual([100, 100]);
    }
  );
});
