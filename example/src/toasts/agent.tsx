import { Check, Sparkle } from 'phosphor-react-native';
import { StyleSheet, Text, View } from 'react-native';
import { toast } from 'react-native-sonner-toasts';
import { isOpen, track } from '../stats/analytics';
import { usePalette } from '../theme';
import { MONO } from '../ui';
import { look, Spinner, success, Title } from './parts';

const STEPS = [
  { now: 'Reading the project', done: 'Read the project', detail: '42 files' },
  { now: 'Looking for the bug', done: 'Found the bug', detail: 'card.tsx' },
  { now: 'Fixing it', done: 'Fixed it', detail: '+18 -6' },
  { now: 'Running the tests', done: 'Ran the tests', detail: '147 passed' },
];

function Agent({ done }: { done: number }) {
  const { ui, green, text, soft } = usePalette();
  const isReady = done === STEPS.length;
  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <Sparkle size={18} color={ui} weight="fill" />
        <Title style={styles.title}>
          {isReady ? 'All done' : 'Agent is working'}
        </Title>
      </View>
      {STEPS.map((step, index) => (
        <View
          key={step.now}
          style={[styles.step, { opacity: index > done ? 0.35 : 1 }]}
        >
          <View style={styles.mark}>
            {index < done ? (
              <Check size={15} color={green} weight="bold" />
            ) : index === done ? (
              <Spinner size={14} color={ui} />
            ) : (
              <View style={[styles.dot, { backgroundColor: soft }]} />
            )}
          </View>
          <Text style={[styles.text, { color: text }]}>
            {index < done ? step.done : step.now}
          </Text>
          {index < done && (
            <Text style={[styles.detail, { color: soft }]}>{step.detail}</Text>
          )}
        </View>
      ))}
    </View>
  );
}

export const showAgent = () => {
  let done = 0;
  const id = toast.custom(
    <Agent done={0} />,
    track('Agent', {
      duration: Infinity,
      styles: { toast: look().toast },
    })
  );

  const interval = setInterval(() => {
    if (!isOpen(id)) {
      clearInterval(interval);
      return;
    }
    done += 1;
    const isReady = done === STEPS.length;
    if (isReady) {
      clearInterval(interval);
      success();
    }
    toast.custom(<Agent done={done} />, {
      id,
      duration: isReady ? 3000 : Infinity,
    });
  }, 1100);
};

const styles = StyleSheet.create({
  card: { padding: 16, gap: 9 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 3,
  },
  title: { fontSize: 16 },
  step: { flexDirection: 'row', alignItems: 'center', gap: 9, height: 19 },
  mark: { width: 18, alignItems: 'center', justifyContent: 'center' },
  dot: { width: 5, height: 5, borderRadius: 3 },
  text: { flex: 1, fontSize: 14, fontWeight: '500' },
  detail: { fontSize: 12, fontFamily: MONO },
});
