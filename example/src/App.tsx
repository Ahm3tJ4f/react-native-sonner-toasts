import { StatusBar } from 'expo-status-bar';
import { useRef, useState, type ComponentRef } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import {
  SafeAreaProvider,
  useSafeAreaInsets,
} from 'react-native-safe-area-context';
import { toast, Toaster } from 'react-native-sonner-toasts';
import { Gallery } from './screens/gallery';
import { Performance } from './screens/performance';
import { DEFAULTS, Setup, type Settings } from './screens/setup';
import { LiveNumber } from './stats/live-text';
import { live, useMonitor } from './stats/monitor';
import { ThemeProvider, usePalette } from './theme';
import { showMusic } from './toasts/music';
import { showSuccess } from './toasts/basics';
import { Press, Segmented } from './ui';

type Tab = 'toasts' | 'setup' | 'performance';

const TABS: { value: Tab; label: string }[] = [
  { value: 'toasts', label: 'Toasts' },
  { value: 'setup', label: 'Setup' },
  { value: 'performance', label: 'Performance' },
];

// Always visible, so you see the numbers while you play with the toasts.
function LivePill({ onPress }: { onPress: () => void }) {
  const { card, text, soft, ui, js } = usePalette();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Live performance"
      accessibilityHint="Opens the performance screen"
      onPress={onPress}
      style={[styles.pill, { backgroundColor: card }]}
    >
      <View style={[styles.key, { backgroundColor: ui }]} />
      <Text style={[styles.pillLabel, { color: soft }]}>UI</Text>
      <LiveNumber
        value={live.uiFps}
        label="UI thread"
        style={[styles.pillNumber, { color: text }]}
      />
      <View style={[styles.key, { backgroundColor: js }]} />
      <Text style={[styles.pillLabel, { color: soft }]}>JS</Text>
      <LiveNumber
        value={live.jsFps}
        label="JavaScript thread"
        style={[styles.pillNumber, { color: text }]}
      />
    </Pressable>
  );
}

function ModalDemo({
  isOpen,
  onClose,
  settings,
}: {
  isOpen: boolean;
  onClose: () => void;
  settings: Settings;
}) {
  const { background, card, text, soft } = usePalette();
  const close = () => {
    toast.dismiss();
    onClose();
  };
  return (
    <Modal
      visible={isOpen}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={close}
    >
      <View style={[styles.modal, { backgroundColor: background }]}>
        <Text style={[styles.modalTitle, { color: text }]}>A modal</Text>
        <Text style={[styles.modalText, { color: soft }]}>
          A modal covers the app and its toasts. This one has its own Toaster,
          so toasts are above it too.
        </Text>
        {[
          { label: 'Success', onPress: showSuccess },
          { label: 'Music player', onPress: showMusic },
          { label: 'Close the modal', onPress: close },
        ].map(({ label, onPress }) => (
          <Press
            key={label}
            onPress={onPress}
            style={[styles.modalButton, { backgroundColor: card }]}
          >
            <Text style={[styles.modalLabel, { color: text }]}>{label}</Text>
          </Press>
        ))}
        <Toaster {...settings} />
      </View>
    </Modal>
  );
}

function Demo({
  settings,
  onChange,
}: {
  settings: Settings;
  onChange: (settings: Settings) => void;
}) {
  useMonitor();
  const { top } = useSafeAreaInsets();
  const { background, text, isDark } = usePalette();
  const [tab, setTab] = useState<Tab>('toasts');
  const [isModalOpen, setModalOpen] = useState(false);
  const scrollView = useRef<ComponentRef<typeof ScrollView>>(null);

  const open = (next: Tab) => {
    // An open stack waits forever, and it would cover the next screen.
    toast.dismiss();
    setTab(next);
    scrollView.current?.scrollTo({ y: 0, animated: false });
  };

  return (
    <View style={[styles.screen, { backgroundColor: background }]}>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <View style={[styles.header, { paddingTop: top + 6 }]}>
        <View style={styles.titleRow}>
          <Text style={[styles.title, { color: text }]}>Sonner</Text>
          <LivePill onPress={() => open('performance')} />
        </View>
        <Segmented options={TABS} value={tab} onChange={open} height={42} />
      </View>
      <ScrollView
        ref={scrollView}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.content}
      >
        {tab === 'toasts' && <Gallery onOpenModal={() => setModalOpen(true)} />}
        {tab === 'setup' && <Setup settings={settings} onChange={onChange} />}
        {tab === 'performance' && <Performance />}
      </ScrollView>
      <Toaster {...settings} />
      <ModalDemo
        isOpen={isModalOpen}
        onClose={() => setModalOpen(false)}
        settings={settings}
      />
    </View>
  );
}

export default function App() {
  const [settings, setSettings] = useState(DEFAULTS);
  return (
    <SafeAreaProvider>
      <ThemeProvider theme={settings.theme}>
        <Demo settings={settings} onChange={setSettings} />
      </ThemeProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  header: { paddingHorizontal: 20, paddingBottom: 12, gap: 14 },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  title: { fontSize: 34, fontWeight: '800', letterSpacing: -1.2 },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 36,
    borderRadius: 18,
    paddingLeft: 13,
    paddingRight: 8,
    gap: 5,
  },
  key: { width: 10, height: 4, borderRadius: 2 },
  pillLabel: { fontSize: 13, fontWeight: '500' },
  pillNumber: { fontSize: 14, fontWeight: '700', width: 32 },
  content: { padding: 20, paddingTop: 8, paddingBottom: 140, gap: 28 },
  modal: { flex: 1, padding: 24, gap: 12 },
  modalTitle: { fontSize: 28, fontWeight: '800', letterSpacing: -0.8 },
  modalText: { fontSize: 16, lineHeight: 23, marginBottom: 12 },
  modalButton: {
    height: 54,
    borderRadius: 18,
    borderCurve: 'continuous',
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalLabel: { fontSize: 16, fontWeight: '600' },
});
