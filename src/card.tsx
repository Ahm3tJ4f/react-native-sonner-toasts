import { memo, useEffect, useState, type ReactNode } from 'react';
import {
  Animated,
  PixelRatio,
  Pressable,
  StyleSheet,
  View,
  type LayoutChangeEvent,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { animateTo, useNativeValue } from './transition';
import type { ToastPosition } from './types';

type AnyStyle = ViewStyle & Record<string, unknown>;
type HeightRange = { min: number; max: number };

type CardProps = {
  style: StyleProp<ViewStyle>;
  contentStyle: Animated.WithAnimatedValue<StyleProp<ViewStyle>>;
  // Undefined until the card is measured.
  height: number | undefined;
  visibleHeight: number;
  // This edge keeps its place when the visible height changes.
  frontEdge: ToastPosition;
  // How far the touch area goes over the other edge.
  backSlop: number;
  onPress: () => void;
  onLayout: (event: LayoutChangeEvent) => void;
  children: ReactNode;
};

type HalvesProps = {
  // The style and the place of the card.
  style: StyleProp<ViewStyle>;
  x: number;
  width: number;
  range: HeightRange;
  shownHeight: Animated.Value;
  frontEdge: ToastPosition;
};

// Space for shadows, and for content that sticks out of the card. Android has
// `dpi / 160` pixels per point, so 160 points are always whole pixels.
const SPACE = 160;

// The halves draw these styles, so the card in front of them must not.
const PAINT =
  /^(experimental_)?(background|boxShadow|elevation|outline|shadow)|^border.*Color$/;
// The halves and the card need these.
const SHAPE = /^(border|direction|opacity)/;

const pick = (
  style: StyleProp<ViewStyle>,
  test: (key: string) => boolean
): AnyStyle =>
  Object.fromEntries(
    Object.entries(StyleSheet.flatten(style) ?? {}).filter(([key]) => test(key))
  );

// The halves can be higher than the visible card. That changes gradients, and
// corners that are in percent or too round to end before the seam.
const needsExactHeight = (style: StyleProp<ViewStyle>, seam: number) =>
  Object.entries(StyleSheet.flatten(style) ?? {}).some(([key, value]) =>
    key.endsWith('Radius')
      ? typeof value !== 'number' || value > seam
      : key === 'experimental_backgroundImage'
  );

// Two full copies of the card, each in a window that shows only one end of it.
// The back half moves, so together they look like a card of any height.
function HalvesView({
  style,
  x,
  width,
  range,
  shownHeight,
  frontEdge,
}: HalvesProps) {
  const isTop = frontEdge === 'top';
  // A whole number of pixels, or React Native moves one half by a pixel.
  const seam = PixelRatio.roundToNearestPixel(range.min / 2);
  const half: AnyStyle = {
    ...pick(style, (key) => PAINT.test(key) || SHAPE.test(key)),
    position: 'absolute',
    left: SPACE,
    width,
    height: range.max,
  };
  // A corner must end before the seam, so very round corners are smaller while
  // the card moves.
  Object.entries(half).forEach(([key, value]) => {
    if (key.endsWith('Radius') && typeof value === 'number') {
      half[key] = Math.min(value, range.min / 2);
    }
  });
  const { marginTop, marginBottom, marginVertical, margin }: ViewStyle =
    StyleSheet.flatten(style) ?? {};
  const frontMargin =
    (isTop ? marginTop : marginBottom) ?? marginVertical ?? margin;
  // React Native rounds a card up that ends in the middle of a pixel. The 0.01
  // makes it round the halves up too.
  const front = (typeof frontMargin === 'number' ? frontMargin : 0) + 0.01;
  const windowStyle: ViewStyle = {
    position: 'absolute',
    left: x - SPACE,
    width: SPACE + width + SPACE,
    overflow: 'hidden',
    pointerEvents: 'none',
    // Android leaves a line between the halves if they meet exactly in the
    // middle of a pixel. This tiny move prevents that.
    transform: [{ translateY: 0.002 }],
  };

  return (
    <>
      <View
        style={{
          ...windowStyle,
          [frontEdge]: front - SPACE,
          height: SPACE + seam,
        }}
      >
        <View style={{ ...half, [frontEdge]: SPACE }} />
      </View>
      <View
        style={{
          ...windowStyle,
          [frontEdge]: front + seam,
          height: range.max - seam + SPACE,
        }}
      >
        <Animated.View
          style={{
            ...half,
            [frontEdge]: -seam - range.max,
            transform: [
              { translateY: Animated.multiply(shownHeight, isTop ? 1 : -1) },
            ],
          }}
        />
      </View>
    </>
  );
}

const Halves = memo(HalvesView);

// A card that can look shorter or taller than its content. An animated `height`
// needs JavaScript in every frame, so two halves of the card slide over each
// other instead, like a telescope.
export function Card({
  style,
  contentStyle,
  height = 0,
  visibleHeight,
  frontEdge,
  backSlop,
  onPress,
  onLayout,
  children,
}: CardProps) {
  const [{ x, width }, setFrame] = useState({ x: 0, width: 0 });
  // The heights that the halves can show. Without a range, there are no halves,
  // and the card draws itself.
  const [range, setRange] = useState<HeightRange>();
  if (height > 0 && (range || visibleHeight !== height)) {
    const min = Math.min(visibleHeight, range?.min ?? height);
    const max = Math.max(visibleHeight, range?.max ?? height);
    if (min !== range?.min || max !== range.max) setRange({ min, max });
  }

  const shownHeight = useNativeValue(visibleHeight);
  const hasHalves = range !== undefined;

  useEffect(() => {
    if (!hasHalves) {
      shownHeight.setValue(visibleHeight);
      return;
    }
    animateTo(shownHeight, visibleHeight).start(({ finished }) => {
      if (!finished) return;
      setRange((last) => {
        if (!last || visibleHeight === height) return undefined;
        // This costs one more render, so only some styles get it.
        return needsExactHeight(style, last.min / 2)
          ? { min: visibleHeight, max: visibleHeight }
          : last;
      });
    });
  }, [shownHeight, hasHalves, visibleHeight, height, style]);

  return (
    <View style={styles.box}>
      {range && (
        <Halves
          style={style}
          // The window around the card starts before it.
          x={x - SPACE}
          width={width}
          range={range}
          shownHeight={shownHeight}
          frontEdge={frontEdge}
        />
      )}
      <View
        // Without this, React Native moves the card to another native view each
        // time that the clip changes.
        collapsable={false}
        style={[
          styles.box,
          styles[frontEdge],
          range && range.min < height && styles.window,
        ]}
      >
        <Pressable
          // Without this, VoiceOver cannot reach the close button.
          accessible={false}
          hitSlop={{ [frontEdge === 'top' ? 'bottom' : 'top']: backSlop }}
          onPress={onPress}
          onLayout={(event) => {
            setFrame(event.nativeEvent.layout);
            onLayout(event);
          }}
          style={
            range
              ? [pick(style, (key) => !PAINT.test(key)), styles.unpainted]
              : style
          }
        >
          <Animated.View
            style={[
              contentStyle,
              // The content of a taller card moves with the back edge, so it
              // comes out from behind the toasts in front.
              range && {
                transform: [
                  {
                    translateY: shownHeight.interpolate({
                      inputRange: [0, height],
                      outputRange: [frontEdge === 'top' ? -height : height, 0],
                      extrapolateRight: 'clamp',
                    }),
                  },
                ],
              },
            ]}
          >
            {children}
          </Animated.View>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    pointerEvents: 'box-none',
  },
  // The window around the card cuts a tall content at the front edge. It has
  // space at the other sides, so it cuts nothing there.
  top: {
    margin: -SPACE,
    marginTop: 0,
    padding: SPACE,
    paddingTop: 0,
  },
  bottom: {
    margin: -SPACE,
    marginBottom: 0,
    padding: SPACE,
    paddingBottom: 0,
  },
  window: {
    overflow: 'hidden',
  },
  unpainted: {
    borderColor: 'transparent',
  },
});
