import { House, Moped } from 'phosphor-react-native';
import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { toast } from 'react-native-sonner-toasts';
import { track } from '../stats/analytics';
import { usePalette } from '../theme';
import { look, Sub, success, Title } from './parts';

const MINUTES = 4;
const MINUTE = 1500;

function Delivery() {
  const { amber, fill, text, green } = usePalette();
  const [left, setLeft] = useState(MINUTES);
  const [width, setWidth] = useState(0);
  const progress = useSharedValue(0.12);
  const hasArrived = left === 0;

  useEffect(() => {
    progress.value = withTiming(1, {
      duration: MINUTES * MINUTE,
      easing: Easing.inOut(Easing.quad),
    });
    const interval = setInterval(
      () => setLeft((last) => Math.max(0, last - 1)),
      MINUTE
    );
    return () => clearInterval(interval);
  }, [progress]);

  useEffect(() => {
    if (hasArrived) success();
  }, [hasArrived]);

  const rider = useAnimatedStyle(() => ({
    transform: [{ translateX: progress.value * (width - 74) }],
  }));
  const road = useAnimatedStyle(() => ({
    width: progress.value * (width - 74) + 18,
  }));

  return (
    <View style={styles.card}>
      <View style={styles.top}>
        <View style={styles.text}>
          <Title style={styles.title}>
            {hasArrived ? 'Your order is here' : 'Your order is on the way'}
          </Title>
          <Sub>
            {hasArrived
              ? 'Kamran is at the door'
              : `Kamran is ${(left * 0.6).toFixed(1)} km away`}
          </Sub>
        </View>
        {!hasArrived && (
          <Text style={[styles.minutes, { color: text }]}>
            {left}
            <Text style={styles.unit}> min</Text>
          </Text>
        )}
      </View>
      <View
        style={styles.route}
        onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
      >
        <View style={[styles.road, { backgroundColor: fill }]} />
        <Animated.View
          style={[styles.done, { backgroundColor: amber }, road]}
        />
        <Animated.View
          style={[styles.rider, { backgroundColor: amber }, rider]}
        >
          <Moped size={20} color="#FFFFFF" weight="fill" />
        </Animated.View>
        <View
          style={[styles.home, { backgroundColor: hasArrived ? green : fill }]}
        >
          <House
            size={18}
            color={hasArrived ? '#FFFFFF' : text}
            weight="fill"
          />
        </View>
      </View>
    </View>
  );
}

export const showDelivery = () =>
  toast.custom(
    <Delivery />,
    track('Delivery', { duration: 9000, styles: { toast: look().toast } })
  );

const styles = StyleSheet.create({
  card: { padding: 16, gap: 14 },
  top: { flexDirection: 'row', alignItems: 'center', gap: 12, height: 40 },
  text: { flex: 1, gap: 1 },
  title: { fontSize: 16 },
  minutes: {
    fontSize: 30,
    fontWeight: '700',
    letterSpacing: -1,
    fontVariant: ['tabular-nums'],
  },
  unit: { fontSize: 15, letterSpacing: 0 },
  route: { height: 34, justifyContent: 'center' },
  road: {
    position: 'absolute',
    left: 0,
    right: 17,
    height: 5,
    borderRadius: 3,
  },
  done: { position: 'absolute', left: 0, height: 5, borderRadius: 3 },
  rider: {
    position: 'absolute',
    left: 0,
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  home: {
    position: 'absolute',
    right: 0,
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
