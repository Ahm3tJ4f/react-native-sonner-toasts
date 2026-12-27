import { Pause, Play, SkipForward } from 'phosphor-react-native';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import { toast } from 'react-native-sonner-toasts';
import { track } from '../stats/analytics';
import { usePalette } from '../theme';
import { Press } from '../ui';
import { Cover } from './art';
import { look, Sub, Title } from './parts';

const SONGS = [
  { title: 'Last Light', artist: 'Mira Voss', color: '#E0497C' },
  { title: 'Slow Orbit', artist: 'The Paper Suns', color: '#1C8A70' },
  { title: 'Blue Marble', artist: 'Aydan', color: '#3B8BEB' },
];

function Bar({
  delay,
  color,
  isPlaying,
}: {
  delay: number;
  color: string;
  isPlaying: boolean;
}) {
  const height = useSharedValue(0.25);

  useEffect(() => {
    if (isPlaying) {
      height.value = withDelay(
        delay,
        withRepeat(
          withTiming(1, { duration: 380, easing: Easing.inOut(Easing.quad) }),
          -1,
          true
        )
      );
    } else {
      cancelAnimation(height);
      height.value = withTiming(0.25, { duration: 200 });
    }
  }, [height, delay, isPlaying]);

  const style = useAnimatedStyle(() => ({
    transform: [{ scaleY: height.value }],
  }));

  return (
    <Animated.View style={[styles.bar, { backgroundColor: color }, style]} />
  );
}

function Music() {
  const { text, fill } = usePalette();
  const [index, setIndex] = useState(0);
  const [isPlaying, setPlaying] = useState(true);
  const song = SONGS[index % SONGS.length]!;
  const progress = useSharedValue(0.3);

  useEffect(() => {
    if (!isPlaying) {
      cancelAnimation(progress);
      return;
    }
    progress.value = withTiming(1, {
      duration: 40000 * (1 - progress.value),
      easing: Easing.linear,
    });
  }, [progress, index, isPlaying]);

  const line = useAnimatedStyle(() => ({ width: `${progress.value * 100}%` }));

  return (
    <View style={styles.card}>
      <Cover index={index % SONGS.length} />
      <View style={styles.middle}>
        <View style={styles.titleRow}>
          <Title style={styles.title}>{song.title}</Title>
          <View style={styles.bars}>
            {[0, 160, 80].map((delay) => (
              <Bar
                key={delay}
                delay={delay}
                color={song.color}
                isPlaying={isPlaying}
              />
            ))}
          </View>
        </View>
        <Sub>{song.artist}</Sub>
        <View style={[styles.track, { backgroundColor: fill }]}>
          <Animated.View
            style={[styles.line, { backgroundColor: song.color }, line]}
          />
        </View>
      </View>
      <Press
        label={isPlaying ? 'Pause' : 'Play'}
        onPress={() => setPlaying(!isPlaying)}
        style={[styles.button, { backgroundColor: fill }]}
      >
        {isPlaying ? (
          <Pause size={18} color={text} weight="fill" />
        ) : (
          <Play size={18} color={text} weight="fill" />
        )}
      </Press>
      <Press
        label="Next song"
        onPress={() => {
          progress.value = 0;
          setPlaying(true);
          setIndex(index + 1);
        }}
        style={styles.button}
      >
        <SkipForward size={20} color={text} weight="fill" />
      </Press>
    </View>
  );
}

export const showMusic = () =>
  toast.custom(
    <Music />,
    track('Music', { duration: 12000, styles: { toast: look().toast } })
  );

const styles = StyleSheet.create({
  card: { flexDirection: 'row', alignItems: 'center', padding: 12, gap: 12 },
  middle: { flex: 1, gap: 1 },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  title: { flexShrink: 1 },
  bars: { flexDirection: 'row', alignItems: 'center', gap: 2, height: 13 },
  bar: { width: 3, height: 13, borderRadius: 2 },
  track: { height: 4, borderRadius: 2, marginTop: 7, overflow: 'hidden' },
  line: { height: 4, borderRadius: 2 },
  button: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: -4,
  },
});
