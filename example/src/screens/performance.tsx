import { Play } from 'phosphor-react-native';
import { Platform, StyleSheet, Text, View } from 'react-native';
import type { SharedValue } from 'react-native-reanimated';
import { resetAnalytics, useAnalytics } from '../stats/analytics';
import { Graph } from '../stats/graph';
import { LiveNumber } from '../stats/live-text';
import { live, type TestResult } from '../stats/monitor';
import { runStressTest, STRESS_TESTS, useStressState } from '../stats/stress';
import { Spinner } from '../toasts/parts';
import { usePalette } from '../theme';
import { Card, Press, Section, SettingRow } from '../ui';

function Rate({
  value,
  name,
  color,
}: {
  value: SharedValue<number>;
  name: string;
  color: string;
}) {
  const { text, soft } = usePalette();
  return (
    <View style={styles.rate}>
      <View style={styles.legend}>
        <View style={[styles.key, { backgroundColor: color }]} />
        <Text style={[styles.label, { color: soft }]}>{name}, fps</Text>
      </View>
      <LiveNumber
        value={value}
        label={`${name}, frames per second`}
        style={[styles.bigNumber, { color: text }]}
      />
    </View>
  );
}

function Load({
  value,
  name,
  unit,
}: {
  value: SharedValue<number>;
  name: string;
  unit: string;
}) {
  const { text, soft } = usePalette();
  return (
    <View style={styles.rate}>
      <Text style={[styles.label, { color: soft }]}>{name}</Text>
      <LiveNumber
        value={value}
        label={name}
        suffix={unit}
        style={[styles.number, { color: text }]}
      />
    </View>
  );
}

function Count({ name, value }: { name: string; value: string }) {
  const { text, soft } = usePalette();
  return (
    <View style={styles.rate}>
      <Text style={[styles.label, { color: soft }]}>{name}</Text>
      <Text style={[styles.number, { color: text }]}>{value}</Text>
    </View>
  );
}

function Result({ title, result }: { title: string; result: TestResult }) {
  const { text } = usePalette();
  return (
    <Card style={styles.result}>
      <Text style={[styles.resultTitle, { color: text }]}>{title}</Text>
      <View style={styles.columns}>
        <Count name="UI thread" value={`${Math.round(result.fps)} fps`} />
        <Count name="Late frames" value={String(result.lateFrames)} />
        <Count
          name="Longest JS stop"
          value={
            result.jsPause < 1000
              ? `${Math.round(result.jsPause)} ms`
              : `${(result.jsPause / 1000).toFixed(1)} s`
          }
        />
      </View>
    </Card>
  );
}

function StressTests() {
  const { ui } = usePalette();
  const { running, last } = useStressState();

  return (
    <Section title="Stress tests">
      {last && <Result {...last} />}
      <Card style={styles.list}>
        {STRESS_TESTS.map((test, index) => (
          <Press
            key={test.title}
            label={test.title}
            onPress={() => runStressTest(test)}
          >
            <SettingRow
              label={test.title}
              hint={test.hint}
              isLast={index === STRESS_TESTS.length - 1}
            >
              {running === test.title ? (
                <Spinner size={20} color={ui} />
              ) : (
                <Play size={18} color={ui} weight="fill" />
              )}
            </SettingRow>
          </Press>
        ))}
      </Card>
    </Section>
  );
}

function ToastNumbers() {
  const { text, soft, line } = usePalette();
  const { opened, dismissed, timedOut, onScreen, openTimes, events } =
    useAnalytics();
  const average =
    openTimes.reduce((sum, ms) => sum + ms, 0) / (openTimes.length || 1);

  return (
    <Section title="Your toasts">
      <Card style={styles.group}>
        <View style={styles.columns}>
          <Count name="Opened" value={String(opened)} />
          <Count name="On screen" value={String(onScreen)} />
          <Count
            name="Time to open"
            value={openTimes.length ? `${average.toFixed(1)} ms` : '0 ms'}
          />
        </View>
        <View style={styles.columns}>
          <Count name="Dismissed" value={String(dismissed)} />
          <Count name="Timed out" value={String(timedOut)} />
          <View style={styles.rate}>
            <Press onPress={resetAnalytics} label="Reset the numbers">
              <Text style={[styles.reset, { color: soft }]}>Reset</Text>
            </Press>
          </View>
        </View>
        {events.length > 0 && (
          <View style={[styles.events, { borderTopColor: line }]}>
            {events.map(({ key, kind, name, ms, count }) => (
              <View key={key} style={styles.event}>
                <Text style={[styles.eventName, { color: text }]}>
                  {count > 1 ? `${name} ×${count}` : name}
                </Text>
                <Text style={[styles.eventText, { color: soft }]}>
                  {kind === 'Opened'
                    ? `Opened in ${ms.toFixed(1)} ms`
                    : `${kind} after ${(ms / 1000).toFixed(1)} s`}
                </Text>
              </View>
            ))}
          </View>
        )}
      </Card>
    </Section>
  );
}

export function Performance() {
  const { ui, js, soft } = usePalette();
  return (
    <>
      <Card style={styles.group}>
        <View style={styles.columns}>
          <Rate value={live.uiFps} name="UI thread" color={ui} />
          <Rate value={live.jsFps} name="JavaScript" color={js} />
        </View>
        <Graph />
        {Platform.OS === 'ios' && (
          <Text style={[styles.note, { color: soft }]}>
            On an iPhone, React Native runs JavaScript at 60 fps at most.
          </Text>
        )}
        <View style={styles.columns}>
          <Load value={live.uiLoad} name="CPU, UI" unit="%" />
          <Load value={live.jsLoad} name="CPU, JS" unit="%" />
          <Load value={live.memory} name="Memory" unit=" MB" />
        </View>
      </Card>
      <StressTests />
      <ToastNumbers />
    </>
  );
}

const styles = StyleSheet.create({
  group: { gap: 18 },
  columns: { flexDirection: 'row', gap: 12 },
  rate: { flex: 1, gap: 2 },
  legend: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  key: { width: 14, height: 4, borderRadius: 2 },
  label: { fontSize: 13, fontWeight: '500' },
  bigNumber: {
    fontSize: 46,
    fontWeight: '700',
    letterSpacing: -2,
  },
  number: {
    fontSize: 22,
    fontWeight: '700',
    letterSpacing: -0.5,
    fontVariant: ['tabular-nums'],
  },
  note: { fontSize: 13, lineHeight: 18 },
  list: { paddingVertical: 4 },
  result: { gap: 12 },
  resultTitle: { fontSize: 16, fontWeight: '600' },
  reset: { fontSize: 15, fontWeight: '600', paddingVertical: 12 },
  events: { borderTopWidth: StyleSheet.hairlineWidth, paddingTop: 12, gap: 9 },
  event: { flexDirection: 'row', justifyContent: 'space-between' },
  eventName: { fontSize: 14, fontWeight: '500' },
  eventText: { fontSize: 14, fontVariant: ['tabular-nums'] },
});
