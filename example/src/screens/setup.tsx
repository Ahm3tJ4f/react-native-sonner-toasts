import { StyleSheet, Text, View } from 'react-native';
import {
  toast,
  type ToasterProps,
  type ToastTheme,
} from 'react-native-sonner-toasts';
import { showStack } from '../toasts/basics';
import { pillLook } from '../toasts/parts';
import { track } from '../stats/analytics';
import { usePalette } from '../theme';
import {
  Card,
  MONO,
  Press,
  Section,
  Segmented,
  SettingRow,
  Stepper,
  Toggle,
} from '../ui';

export type Settings = Required<Omit<ToasterProps, 'offset'>>;

export const DEFAULTS: Settings = {
  position: 'bottom',
  theme: 'system',
  swipeToDismissDirection: 'left',
  duration: 3000,
  visibleToasts: 3,
  gap: 12,
  closeButton: false,
  expand: false,
};

const LIBRARY_DEFAULTS: Settings = { ...DEFAULTS, theme: 'light' };

const toCode = (settings: Settings) => {
  const props = (Object.keys(settings) as (keyof Settings)[])
    .filter((key) => settings[key] !== LIBRARY_DEFAULTS[key])
    .map((key) => {
      const value = settings[key];
      if (value === true) return `  ${key}`;
      return typeof value === 'string'
        ? `  ${key}="${value}"`
        : `  ${key}={${value}}`;
    });
  return props.length === 0
    ? '<Toaster />'
    : `<Toaster\n${props.join('\n')}\n/>`;
};

export function Setup({
  settings,
  onChange,
}: {
  settings: Settings;
  onChange: (settings: Settings) => void;
}) {
  const { text, soft, background } = usePalette();

  // Every change shows a toast, so you see what it does.
  const set =
    <Key extends keyof Settings>(key: Key) =>
    (value: Settings[Key]) => {
      onChange({ ...settings, [key]: value });
      if (key === 'theme') toast.dismiss();
      // After the render, or it has the old colors and the old place.
      setTimeout(() => {
        const options = { duration: 2500, styles: pillLook() };
        toast(`${key}: ${value}`, track('Setting', options));
      }, 60);
    };

  return (
    <>
      <Card>
        <Text style={[styles.code, { color: text }]}>{toCode(settings)}</Text>
      </Card>
      <Press
        onPress={showStack}
        style={[styles.preview, { backgroundColor: text }]}
      >
        <Text style={[styles.previewLabel, { color: background }]}>
          Show three toasts
        </Text>
      </Press>
      <Section title="Look">
        <Card style={styles.group}>
          <Choice label="Position">
            <Segmented
              value={settings.position}
              onChange={set('position')}
              options={[
                { value: 'top', label: 'Top' },
                { value: 'bottom', label: 'Bottom' },
              ]}
            />
          </Choice>
          <Choice label="Theme">
            <Segmented<ToastTheme>
              value={settings.theme}
              onChange={set('theme')}
              options={[
                { value: 'light', label: 'Light' },
                { value: 'dark', label: 'Dark' },
                { value: 'system', label: 'System' },
              ]}
            />
          </Choice>
        </Card>
      </Section>
      <Section title="Behavior">
        <Card style={styles.group}>
          <Choice label="Swipe to close">
            <Segmented
              value={settings.swipeToDismissDirection}
              onChange={set('swipeToDismissDirection')}
              options={[
                { value: 'left', label: 'Left or right' },
                { value: 'up', label: 'Up or down' },
              ]}
            />
          </Choice>
          <Choice label="Closes after">
            <Segmented
              value={settings.duration}
              onChange={set('duration')}
              options={[
                { value: 2000, label: '2 s' },
                { value: 3000, label: '3 s' },
                { value: 6000, label: '6 s' },
                { value: Infinity, label: 'Never' },
              ]}
            />
          </Choice>
        </Card>
        <Card style={styles.list}>
          <SettingRow label="Visible toasts">
            <Stepper
              label="Visible toasts"
              value={settings.visibleToasts}
              min={1}
              max={6}
              onChange={set('visibleToasts')}
            />
          </SettingRow>
          <SettingRow label="Gap">
            <Stepper
              label="Gap"
              value={settings.gap}
              min={4}
              max={28}
              step={4}
              onChange={set('gap')}
            />
          </SettingRow>
          <SettingRow label="Close button">
            <Toggle
              label="Close button"
              value={settings.closeButton}
              onChange={set('closeButton')}
            />
          </SettingRow>
          <SettingRow
            label="Start open"
            hint="Timers wait while the stack is open"
            isLast
          >
            <Toggle
              label="Start open"
              value={settings.expand}
              onChange={set('expand')}
            />
          </SettingRow>
        </Card>
      </Section>
      <Press onPress={() => onChange(DEFAULTS)} style={styles.reset}>
        <Text style={[styles.resetLabel, { color: soft }]}>Reset</Text>
      </Press>
    </>
  );
}

function Choice({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  const { text } = usePalette();
  return (
    <View style={styles.choice}>
      <Text style={[styles.choiceLabel, { color: text }]}>{label}</Text>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  code: { fontFamily: MONO, fontSize: 14, lineHeight: 21 },
  preview: {
    height: 52,
    borderRadius: 18,
    borderCurve: 'continuous',
    alignItems: 'center',
    justifyContent: 'center',
  },
  previewLabel: { fontSize: 16, fontWeight: '700' },
  group: { gap: 18 },
  list: { paddingVertical: 4 },
  choice: { gap: 9 },
  choiceLabel: { fontSize: 16, fontWeight: '500' },
  reset: { height: 44, alignItems: 'center', justifyContent: 'center' },
  resetLabel: { fontSize: 16, fontWeight: '600' },
});
