import { Coffee } from 'phosphor-react-native';
import { StyleSheet, Text, View } from 'react-native';
import { toast } from 'react-native-sonner-toasts';
import { isOpen, track } from '../stats/analytics';
import { usePalette } from '../theme';
import { DrawnCheck, look, Spinner, Sub, success, Title } from './parts';

function Payment({ isPaid }: { isPaid: boolean }) {
  const { text, soft } = usePalette();
  return (
    <View style={styles.card}>
      <View style={styles.shop}>
        <Coffee size={24} color="#FFFFFF" weight="fill" />
      </View>
      <View style={styles.text}>
        <Title>Corner Coffee</Title>
        <Sub>{isPaid ? 'Paid with Visa 4242' : 'Paying'}</Sub>
      </View>
      <Text style={[styles.amount, { color: isPaid ? text : soft }]}>
        $6.40
      </Text>
      <View style={styles.state}>
        {isPaid ? <DrawnCheck size={26} /> : <Spinner size={24} />}
      </View>
    </View>
  );
}

export const showPayment = () => {
  const id = toast.custom(
    <Payment isPaid={false} />,
    track('Payment', {
      duration: Infinity,
      dismissible: false,
      styles: { toast: look().toast },
    })
  );
  setTimeout(() => {
    if (!isOpen(id)) return;
    success();
    toast.custom(<Payment isPaid />, {
      id,
      duration: 3000,
      dismissible: true,
    });
  }, 1300);
};

const styles = StyleSheet.create({
  card: { flexDirection: 'row', alignItems: 'center', padding: 14, gap: 12 },
  shop: {
    width: 46,
    height: 46,
    borderRadius: 13,
    borderCurve: 'continuous',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#8A4B2A',
  },
  text: { flex: 1, gap: 1 },
  amount: {
    fontSize: 18,
    fontWeight: '700',
    letterSpacing: -0.4,
    fontVariant: ['tabular-nums'],
  },
  state: { width: 26, alignItems: 'center' },
});
