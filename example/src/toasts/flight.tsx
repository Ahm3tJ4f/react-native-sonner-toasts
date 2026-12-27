import { AirplaneTilt } from 'phosphor-react-native';
import { StyleSheet, Text, View } from 'react-native';
import { toast } from 'react-native-sonner-toasts';
import { track } from '../stats/analytics';
import { usePalette } from '../theme';
import { look, Sub } from './parts';

function City({ code, time }: { code: string; time: string }) {
  const { text } = usePalette();
  return (
    <View>
      <Text style={[styles.code, { color: text }]}>{code}</Text>
      <Sub>{time}</Sub>
    </View>
  );
}

function Fact({
  label,
  value,
  oldValue,
}: {
  label: string;
  value: string;
  oldValue?: string;
}) {
  const { text, soft, amber } = usePalette();
  return (
    <View style={styles.fact}>
      <Sub>{label}</Sub>
      <View style={styles.values}>
        {oldValue && (
          <Text style={[styles.value, styles.old, { color: soft }]}>
            {oldValue}
          </Text>
        )}
        <Text style={[styles.value, { color: oldValue ? amber : text }]}>
          {value}
        </Text>
      </View>
    </View>
  );
}

function Flight() {
  const { line, ui } = usePalette();
  return (
    <View style={styles.card}>
      <View style={styles.route}>
        <City code="GYD" time="18:40" />
        <View style={styles.path}>
          <View style={[styles.dash, { borderColor: line }]} />
          <AirplaneTilt
            size={22}
            color={ui}
            weight="fill"
            style={styles.plane}
          />
          <View style={[styles.dash, { borderColor: line }]} />
        </View>
        <City code="LIS" time="23:15" />
      </View>
      <View style={[styles.facts, { borderTopColor: line }]}>
        <Fact label="Gate" oldValue="14" value="22" />
        <Fact label="Boarding" value="18:05" />
        <Fact label="Seat" value="12A" />
      </View>
    </View>
  );
}

export const showFlight = () =>
  toast.custom(
    <Flight />,
    track('Flight', { duration: 8000, styles: { toast: look().toast } })
  );

const styles = StyleSheet.create({
  card: { padding: 16, gap: 12 },
  route: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  code: { fontSize: 28, fontWeight: '800', letterSpacing: -0.8 },
  path: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8 },
  dash: { flex: 1, borderTopWidth: 2, borderStyle: 'dashed' },
  plane: { transform: [{ rotate: '45deg' }] },
  facts: {
    flexDirection: 'row',
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingTop: 11,
  },
  fact: { flex: 1 },
  values: { flexDirection: 'row', gap: 6 },
  value: { fontSize: 16, fontWeight: '700', fontVariant: ['tabular-nums'] },
  old: { textDecorationLine: 'line-through', fontWeight: '500' },
});
