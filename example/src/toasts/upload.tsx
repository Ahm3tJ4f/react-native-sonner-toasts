import { FilmSlate } from 'phosphor-react-native';
import { StyleSheet, View } from 'react-native';
import { toast } from 'react-native-sonner-toasts';
import { isOpen, track } from '../stats/analytics';
import { usePalette } from '../theme';
import {
  Action,
  DrawnCheck,
  look,
  ProgressRing,
  Sub,
  success,
  Title,
} from './parts';

const SIZE = 128;
const STEP = 250;

function Upload({ sent, onCancel }: { sent: number; onCancel: () => void }) {
  const { ui } = usePalette();
  const left = Math.ceil(((SIZE - sent) / SIZE) * 4);
  return (
    <View style={styles.card}>
      <ProgressRing progress={sent / SIZE}>
        <FilmSlate size={20} color={ui} weight="fill" />
      </ProgressRing>
      <View style={styles.text}>
        <Title>Summer in Gabala.mov</Title>
        <Sub>
          {Math.round(sent)} of {SIZE} MB, {left} s left
        </Sub>
      </View>
      <Action label="Cancel" onPress={onCancel} />
    </View>
  );
}

export const showUpload = () => {
  let sent = 0;

  const cancel = () => toast.dismiss(id);
  const id = toast.custom(
    <Upload sent={0} onCancel={cancel} />,
    track('Upload', { duration: Infinity, styles: look() })
  );

  const interval = setInterval(() => {
    if (!isOpen(id)) {
      clearInterval(interval);
      return;
    }
    sent = Math.min(SIZE, sent + 5 + Math.random() * 7);
    if (sent < SIZE) {
      toast.custom(<Upload sent={sent} onCancel={cancel} />, { id });
      return;
    }
    clearInterval(interval);
    success();
    toast('Video uploaded', {
      id,
      jsx: undefined,
      icon: <DrawnCheck size={46} />,
      description: 'Summer in Gabala.mov',
      duration: 3000,
    });
  }, STEP);
};

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    alignSelf: 'stretch',
  },
  text: { flex: 1, gap: 1 },
});
