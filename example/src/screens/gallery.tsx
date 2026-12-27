import {
  AirplaneTilt,
  ArrowsClockwise,
  ArrowUUpLeft,
  Browsers,
  CaretRight,
  ChatCircle,
  Check,
  CloudArrowUp,
  ContactlessPayment,
  LinkSimple,
  Moped,
  MusicNotes,
  Phone,
  Play,
  Sparkle,
  Stack,
  Stop,
  Trash,
  Tray,
  Warning,
  X,
  type IconProps,
} from 'phosphor-react-native';
import { useEffect, useRef, useState, type ComponentType } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { toast, toastStore } from 'react-native-sonner-toasts';
import { showAgent } from '../toasts/agent';
import {
  showCloseButton,
  showDefault,
  showError,
  showPill,
  showPromise,
  showStack,
  showSuccess,
  showUndo,
  showUpdates,
} from '../toasts/basics';
import { showCall } from '../toasts/call';
import { showChat } from '../toasts/chat';
import { showConfirm } from '../toasts/confirm';
import { showDelivery } from '../toasts/delivery';
import { showFlight } from '../toasts/flight';
import { showMusic } from '../toasts/music';
import { showPayment } from '../toasts/payment';
import { showUpload } from '../toasts/upload';
import { usePalette } from '../theme';
import { Card, MONO, Press, Section, SettingRow } from '../ui';

type Demo = {
  title: string;
  code: string;
  icon: ComponentType<IconProps>;
  color: string;
  show: () => void;
};

const BASICS: Demo[] = [
  {
    title: 'Default',
    code: 'toast()',
    icon: Tray,
    color: '#6E6E7A',
    show: showDefault,
  },
  {
    title: 'Success',
    code: 'with an icon',
    icon: Check,
    color: '#16A34A',
    show: showSuccess,
  },
  {
    title: 'Error',
    code: 'with a button',
    icon: Warning,
    color: '#E0303A',
    show: showError,
  },
  {
    title: 'Promise',
    code: 'promise()',
    icon: ArrowsClockwise,
    color: '#0A6CFF',
    show: showPromise,
  },
  {
    title: 'Undo',
    code: 'update by id',
    icon: ArrowUUpLeft,
    color: '#C27803',
    show: showUndo,
  },
  {
    title: 'Close',
    code: 'closeButton',
    icon: X,
    color: '#6E6E7A',
    show: showCloseButton,
  },
];

const APPS: Demo[] = [
  {
    title: 'Music player',
    code: 'custom()',
    icon: MusicNotes,
    color: '#E0497C',
    show: showMusic,
  },
  {
    title: 'Incoming call',
    code: 'dismissible: false',
    icon: Phone,
    color: '#16A34A',
    show: showCall,
  },
  {
    title: 'AI agent',
    code: 'update by id',
    icon: Sparkle,
    color: '#0A6CFF',
    show: showAgent,
  },
  {
    title: 'Upload',
    code: 'update by id',
    icon: CloudArrowUp,
    color: '#1391B8',
    show: showUpload,
  },
  {
    title: 'Food delivery',
    code: 'custom()',
    icon: Moped,
    color: '#D98200',
    show: showDelivery,
  },
  {
    title: 'Chat message',
    code: 'buttons inside',
    icon: ChatCircle,
    color: '#E2553D',
    show: showChat,
  },
  {
    title: 'Payment',
    code: 'update by id',
    icon: ContactlessPayment,
    color: '#8A4B2A',
    show: showPayment,
  },
  {
    title: 'Flight',
    code: 'custom()',
    icon: AirplaneTilt,
    color: '#3565C9',
    show: showFlight,
  },
  {
    title: 'Question',
    code: 'duration: Infinity',
    icon: Trash,
    color: '#D92D36',
    show: showConfirm,
  },
  {
    title: 'Link copied',
    code: 'styles',
    icon: LinkSimple,
    color: '#6E6E7A',
    show: showPill,
  },
];

const SHOW: [() => void, number][] = [
  [showPill, 1300],
  [showMusic, 2600],
  [showChat, 2600],
  [showFlight, 2600],
  [() => toastStore.setExpanded(true), 2600],
  [() => toastStore.setExpanded(false), 1200],
  [showAgent, 5600],
  [showPayment, 3200],
  [showDelivery, 3000],
  [() => toastStore.setExpanded(true), 1600],
  [() => toast.dismiss(), 600],
];

function SmallTile({ title, code, icon: Icon, color, show }: Demo) {
  const palette = usePalette();
  return (
    <View style={styles.third}>
      <Press
        label={title}
        onPress={show}
        style={[styles.small, { backgroundColor: palette.card }]}
      >
        <Icon size={24} color={color} weight="bold" />
        <Text style={[styles.smallTitle, { color: palette.text }]}>
          {title}
        </Text>
        <Text
          numberOfLines={1}
          adjustsFontSizeToFit
          style={[styles.code, { color: palette.soft }]}
        >
          {code}
        </Text>
      </Press>
    </View>
  );
}

function Tile({ title, code, icon: Icon, color, show }: Demo) {
  const palette = usePalette();
  return (
    <View style={styles.half}>
      <Press
        label={title}
        onPress={show}
        style={[styles.tile, { backgroundColor: palette.card }]}
      >
        <View style={[styles.icon, { backgroundColor: color }]}>
          <Icon size={23} color="#FFFFFF" weight="fill" />
        </View>
        <View style={styles.tileText}>
          <Text style={[styles.tileTitle, { color: palette.text }]}>
            {title}
          </Text>
          <Text
            numberOfLines={1}
            style={[styles.code, { color: palette.soft }]}
          >
            {code}
          </Text>
        </View>
      </Press>
    </View>
  );
}

// Plays the best toasts one after the other.
function ShowButton() {
  const { text, background } = usePalette();
  const [isPlaying, setPlaying] = useState(false);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);

  const clear = () => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
  };
  useEffect(() => clear, []);

  const play = () => {
    toast.dismiss();
    let at = 300;
    for (const [step, time] of SHOW) {
      timers.current.push(setTimeout(step, at));
      at += time;
    }
    timers.current.push(setTimeout(() => setPlaying(false), at));
    setPlaying(true);
  };

  const stop = () => {
    clear();
    toast.dismiss();
    setPlaying(false);
  };

  const Icon = isPlaying ? Stop : Play;
  return (
    <Press
      onPress={isPlaying ? stop : play}
      style={[styles.show, { backgroundColor: text }]}
    >
      <Icon size={18} color={background} weight="fill" />
      <Text style={[styles.showLabel, { color: background }]}>
        {isPlaying ? 'Stop' : 'Play the show'}
      </Text>
    </Press>
  );
}

export function Gallery({ onOpenModal }: { onOpenModal: () => void }) {
  const { soft } = usePalette();
  const rows = [
    {
      label: 'Stack of three',
      hint: 'Tap it to open and close it',
      icon: Stack,
      show: showStack,
    },
    {
      label: 'Countdown',
      hint: 'One toast, updated 5 times',
      icon: ArrowsClockwise,
      show: showUpdates,
    },
    {
      label: 'Over a modal',
      hint: 'With a second Toaster',
      icon: Browsers,
      show: onOpenModal,
    },
    {
      label: 'Close all',
      hint: 'toast.dismiss()',
      icon: X,
      show: () => toast.dismiss(),
    },
  ];

  return (
    <>
      <ShowButton />
      <Section title="Basics">
        <View style={styles.grid}>
          {BASICS.map((demo) => (
            <SmallTile key={demo.title} {...demo} />
          ))}
        </View>
      </Section>
      <Section title="Like in real apps">
        <View style={styles.grid}>
          {APPS.map((demo) => (
            <Tile key={demo.title} {...demo} />
          ))}
        </View>
      </Section>
      <Section title="More">
        <Card style={styles.list}>
          {rows.map(({ label, hint, show }, index) => (
            <Press key={label} label={label} onPress={show}>
              <SettingRow
                label={label}
                hint={hint}
                isLast={index === rows.length - 1}
              >
                <CaretRight size={16} color={soft} weight="bold" />
              </SettingRow>
            </Press>
          ))}
        </Card>
      </Section>
    </>
  );
}

const styles = StyleSheet.create({
  show: {
    height: 54,
    borderRadius: 18,
    borderCurve: 'continuous',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 9,
  },
  showLabel: { fontSize: 17, fontWeight: '700', letterSpacing: -0.2 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', margin: -5 },
  third: { width: '33.333%', padding: 5 },
  half: { width: '50%', padding: 5 },
  small: {
    borderRadius: 20,
    borderCurve: 'continuous',
    padding: 13,
    height: 98,
  },
  smallTitle: { fontSize: 15, fontWeight: '600', marginTop: 'auto' },
  tile: {
    borderRadius: 22,
    borderCurve: 'continuous',
    padding: 14,
    height: 124,
    justifyContent: 'space-between',
  },
  icon: {
    width: 42,
    height: 42,
    borderRadius: 13,
    borderCurve: 'continuous',
    alignItems: 'center',
    justifyContent: 'center',
  },
  tileText: { gap: 2 },
  tileTitle: { fontSize: 16, fontWeight: '600', letterSpacing: -0.2 },
  code: { fontSize: 11, fontFamily: MONO },
  list: { paddingVertical: 4 },
});
