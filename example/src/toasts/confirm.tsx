import { Trash } from 'phosphor-react-native';
import { StyleSheet, View } from 'react-native';
import { toast } from 'react-native-sonner-toasts';
import { track } from '../stats/analytics';
import { usePalette } from '../theme';
import {
  Action,
  DrawnCheck,
  IconBadge,
  look,
  Sub,
  success,
  Title,
} from './parts';

function Confirm({
  onCancel,
  onDelete,
}: {
  onCancel: () => void;
  onDelete: () => void;
}) {
  const { red } = usePalette();
  return (
    <View style={styles.card}>
      <View style={styles.top}>
        <IconBadge color={red} size={42}>
          <Trash size={21} color={red} weight="fill" />
        </IconBadge>
        <View style={styles.text}>
          <Title style={styles.title}>Delete 3 photos?</Title>
          <Sub>You cannot get them back.</Sub>
        </View>
      </View>
      <View style={styles.buttons}>
        <Action label="Keep" onPress={onCancel} isWide />
        <Action
          label="Delete"
          onPress={onDelete}
          color="#FFFFFF"
          background="#D92D36"
          isWide
        />
      </View>
    </View>
  );
}

export const showConfirm = () => {
  const id = toast.custom(
    <Confirm
      onCancel={() => toast.dismiss(id)}
      onDelete={() => {
        success();
        toast('3 photos deleted', {
          id,
          jsx: undefined,
          icon: <DrawnCheck />,
          duration: 2500,
          dismissible: true,
        });
      }}
    />,
    track('Question', {
      duration: Infinity,
      dismissible: false,
      styles: look(),
    })
  );
};

const styles = StyleSheet.create({
  card: { alignSelf: 'stretch', gap: 14, padding: 2 },
  top: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  text: { flex: 1, gap: 1 },
  title: { fontSize: 16 },
  buttons: { flexDirection: 'row', gap: 10 },
});
