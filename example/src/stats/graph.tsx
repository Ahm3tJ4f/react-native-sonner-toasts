import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, {
  useAnimatedProps,
  type SharedValue,
} from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';
import { usePalette } from '../theme';
import { live, SAMPLES } from './monitor';

const AnimatedPath = Animated.createAnimatedComponent(Path);
const HEIGHT = 120;

const toPath = (samples: number[], width: number, max: number) => {
  'worklet';
  const step = width / (SAMPLES - 1);
  const start = SAMPLES - samples.length;
  return samples
    .map((fps, index) => {
      const x = (start + index) * step;
      const y = HEIGHT - 2 - (Math.min(fps, max) / max) * (HEIGHT - 6);
      return `${index === 0 ? 'M' : 'L'}${x.toFixed(1)} ${y.toFixed(1)}`;
    })
    .join('');
};

function Line({
  name,
  width,
  color,
}: {
  name: 'ui' | 'js';
  width: number;
  color: string;
}) {
  const history: SharedValue<{ ui: number[]; js: number[] }> = live.history;
  const { refreshRate } = live;
  const animatedProps = useAnimatedProps(() => ({
    d:
      history.value[name].length > 1
        ? toPath(history.value[name], width, refreshRate.value)
        : 'M0 0',
  }));

  return (
    <AnimatedPath
      animatedProps={animatedProps}
      stroke={color}
      strokeWidth={2.5}
      strokeLinejoin="round"
      strokeLinecap="round"
      fill="none"
    />
  );
}

// The frames per second of both threads in the last 7 seconds.
export function Graph() {
  const { ui, js, line, soft } = usePalette();
  const [width, setWidth] = useState(0);

  return (
    <View onLayout={(event) => setWidth(event.nativeEvent.layout.width)}>
      {[0, 0.5, 1].map((part) => (
        <View
          key={part}
          style={[styles.grid, { top: part * HEIGHT, backgroundColor: line }]}
        />
      ))}
      <Svg width={width} height={HEIGHT}>
        <Line name="js" width={width} color={js} />
        <Line name="ui" width={width} color={ui} />
      </Svg>
      <View style={styles.times}>
        <Text style={[styles.time, { color: soft }]}>7 s ago</Text>
        <Text style={[styles.time, { color: soft }]}>now</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  grid: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: StyleSheet.hairlineWidth,
  },
  times: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 6,
  },
  time: { fontSize: 12 },
});
