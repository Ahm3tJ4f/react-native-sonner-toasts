import { StyleSheet, Text, View } from 'react-native';
import { toast } from 'react-native-sonner-toasts';
import { track } from '../stats/analytics';
import { usePalette } from '../theme';
import { Avatar } from './art';
import { Action, DrawnCheck, look, Sub, success, Title } from './parts';

const REPLIES = ['On my way', '5 minutes', 'Order for me'];

function Chat({ onReply }: { onReply: (text: string) => void }) {
  const { text } = usePalette();
  return (
    <View style={styles.card}>
      <View style={styles.top}>
        <Avatar initials="RM" colors={['#FF8A4C', '#E23D5B']} />
        <View style={styles.text}>
          <View style={styles.nameRow}>
            <Title style={styles.name}>Rauf Mammadov</Title>
            <Sub>now</Sub>
          </View>
          <Text style={[styles.message, { color: text }]}>
            We got the table by the window. How far away are you?
          </Text>
        </View>
      </View>
      <View style={styles.replies}>
        {REPLIES.map((reply) => (
          <Action key={reply} label={reply} onPress={() => onReply(reply)} />
        ))}
      </View>
    </View>
  );
}

export const showChat = () => {
  const id = toast.custom(
    <Chat
      onReply={(reply) => {
        success();
        toast('Sent to Rauf', {
          id,
          jsx: undefined,
          icon: <DrawnCheck />,
          description: reply,
          duration: 2000,
        });
      }}
    />,
    track('Message', {
      duration: 10000,
      styles: look(),
    })
  );
};

const styles = StyleSheet.create({
  card: { alignSelf: 'stretch', gap: 12 },
  top: { flexDirection: 'row', gap: 12 },
  text: { flex: 1, gap: 2 },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  name: { flex: 1 },
  message: { fontSize: 14, lineHeight: 19 },
  replies: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
});
