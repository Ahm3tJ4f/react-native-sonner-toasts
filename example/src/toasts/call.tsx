import { Phone } from 'phosphor-react-native';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { toast } from 'react-native-sonner-toasts';
import { track } from '../stats/analytics';
import { usePalette } from '../theme';
import { Press } from '../ui';
import { Avatar } from './art';
import { look, Sub, success, Title } from './parts';

function Pulse({ delay }: { delay: number }) {
  const { green } = usePalette();
  const progress = useSharedValue(0);

  useEffect(() => {
    progress.value = withDelay(
      delay,
      withRepeat(
        withTiming(1, { duration: 1600, easing: Easing.out(Easing.quad) }),
        -1
      )
    );
  }, [progress, delay]);

  const style = useAnimatedStyle(() => ({
    opacity: 0.5 * (1 - progress.value),
    transform: [{ scale: 1 + progress.value * 0.55 }],
  }));

  return (
    <Animated.View style={[styles.pulse, { backgroundColor: green }, style]} />
  );
}

// The green phone shakes a little, like a phone that rings.
function RingingPhone() {
  const angle = useSharedValue(0);

  useEffect(() => {
    const shake = (to: number) => withTiming(to, { duration: 70 });
    angle.value = withRepeat(
      withSequence(
        shake(-14),
        shake(14),
        shake(-14),
        shake(14),
        shake(0),
        withDelay(900, shake(0))
      ),
      -1
    );
  }, [angle]);

  const style = useAnimatedStyle(() => ({
    transform: [{ rotate: `${angle.value}deg` }],
  }));

  return (
    <Animated.View style={style}>
      <Phone size={21} color="#FFFFFF" weight="fill" />
    </Animated.View>
  );
}

const HangUp = () => (
  <Phone size={21} color="#FFFFFF" weight="fill" style={styles.hangUp} />
);

const Caller = () => <Avatar initials="NA" colors={['#7B61FF', '#D65CC8']} />;

function Ringing({
  onAccept,
  onDecline,
}: {
  onAccept: () => void;
  onDecline: () => void;
}) {
  const { red, green } = usePalette();
  return (
    <View style={styles.card}>
      <View>
        <Pulse delay={0} />
        <Pulse delay={800} />
        <Caller />
      </View>
      <View style={styles.text}>
        <Title style={styles.name}>Nigar Aliyeva</Title>
        <Sub>Incoming call</Sub>
      </View>
      <Press
        label="Decline"
        onPress={onDecline}
        style={[styles.button, { backgroundColor: red }]}
      >
        <HangUp />
      </Press>
      <Press
        label="Accept"
        onPress={onAccept}
        style={[styles.button, { backgroundColor: green }]}
      >
        <RingingPhone />
      </Press>
    </View>
  );
}

function OnCall({ onEnd }: { onEnd: () => void }) {
  const { red, green } = usePalette();
  const [seconds, setSeconds] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => setSeconds((last) => last + 1), 1000);
    return () => clearInterval(interval);
  }, []);

  return (
    <View style={styles.card}>
      <Caller />
      <View style={styles.text}>
        <Title style={styles.name}>Nigar Aliyeva</Title>
        <Sub style={{ color: green }}>
          {Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, '0')}
        </Sub>
      </View>
      <Press
        label="End the call"
        onPress={onEnd}
        style={[styles.button, { backgroundColor: red }]}
      >
        <HangUp />
      </Press>
    </View>
  );
}

export const showCall = () => {
  const id = toast.custom(
    <Ringing
      onDecline={() => toast.dismiss(id)}
      onAccept={() => {
        success();
        // The same id, so the toast changes and stays in its place.
        toast.custom(<OnCall onEnd={() => toast.dismiss(id)} />, { id });
      }}
    />,
    track('Call', {
      duration: Infinity,
      dismissible: false,
      styles: { toast: look().toast },
    })
  );
};

const styles = StyleSheet.create({
  card: { flexDirection: 'row', alignItems: 'center', padding: 14, gap: 12 },
  text: { flex: 1, gap: 1 },
  name: { fontSize: 16 },
  hangUp: { transform: [{ rotate: '135deg' }] },
  pulse: { ...StyleSheet.absoluteFill, borderRadius: 22 },
  button: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
