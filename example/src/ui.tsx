import * as Haptics from 'expo-haptics';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import {
  Platform,
  Pressable,
  type StyleProp,
  StyleSheet,
  Switch,
  Text,
  View,
  type ViewStyle,
} from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { usePalette } from './theme';

export const EASE_OUT = Easing.bezier(0.23, 1, 0.32, 1);
export const MONO = Platform.OS === 'ios' ? 'ui-monospace' : 'monospace';

type PressProps = {
  onPress?: () => void;
  style?: StyleProp<ViewStyle>;
  children: ReactNode;
  label?: string;
  isDisabled?: boolean;
};

// A button that gets a little smaller under the finger.
export function Press({
  onPress,
  style,
  children,
  label,
  isDisabled = false,
}: PressProps) {
  const scale = useSharedValue(1);
  const animated = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));
  const press = (to: number) => () => {
    scale.value = withTiming(to, { duration: 140, easing: EASE_OUT });
  };

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: isDisabled }}
      disabled={isDisabled}
      onPressIn={press(0.96)}
      onPressOut={press(1)}
      onPress={() => {
        Haptics.selectionAsync();
        onPress?.();
      }}
    >
      <Animated.View style={[style, animated]}>{children}</Animated.View>
    </Pressable>
  );
}

export function Section({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  const { text } = usePalette();
  return (
    <View style={styles.section}>
      <Text style={[styles.sectionTitle, { color: text }]}>{title}</Text>
      {children}
    </View>
  );
}

export function Card({
  children,
  style,
}: {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
}) {
  const { card } = usePalette();
  return (
    <View style={[styles.card, { backgroundColor: card }, style]}>
      {children}
    </View>
  );
}

type Option<T> = { value: T; label: string };

export function Segmented<T>({
  options,
  value,
  onChange,
  height = 36,
}: {
  options: Option<T>[];
  value: T;
  onChange: (value: T) => void;
  height?: number;
}) {
  const palette = usePalette();
  const [width, setWidth] = useState(0);
  const index = options.findIndex((option) => option.value === value);
  const step = (width - 6) / options.length;
  const x = useSharedValue(0);
  const hasPlace = useRef(false);

  useEffect(() => {
    if (step < 0) return;
    // At first, the thumb is already in its place.
    x.value = hasPlace.current
      ? withTiming(index * step, { duration: 240, easing: EASE_OUT })
      : index * step;
    hasPlace.current = true;
  }, [x, index, step]);

  const thumb = useAnimatedStyle(() => ({
    transform: [{ translateX: x.value }],
  }));

  return (
    <View
      onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
      style={[styles.segmented, { backgroundColor: palette.fill, height }]}
    >
      <Animated.View
        style={[
          styles.thumb,
          { width: Math.max(0, step) },
          { backgroundColor: palette.isDark ? '#4A4A52' : '#FFFFFF' },
          thumb,
        ]}
      />
      {options.map((option) => (
        <Pressable
          key={option.label}
          accessibilityRole="button"
          accessibilityState={{ selected: option.value === value }}
          style={styles.segment}
          onPress={() => {
            if (option.value === value) return;
            Haptics.selectionAsync();
            onChange(option.value);
          }}
        >
          <Text
            style={[
              styles.segmentLabel,
              { color: option.value === value ? palette.text : palette.soft },
            ]}
          >
            {option.label}
          </Text>
        </Pressable>
      ))}
    </View>
  );
}

export function SettingRow({
  label,
  hint,
  children,
  isLast,
}: {
  label: string;
  hint?: string;
  children: ReactNode;
  isLast?: boolean;
}) {
  const palette = usePalette();
  return (
    <View
      style={[
        styles.row,
        !isLast && styles.divider,
        { borderBottomColor: palette.line },
      ]}
    >
      <View style={styles.rowText}>
        <Text style={[styles.rowLabel, { color: palette.text }]}>{label}</Text>
        {hint && (
          <Text style={[styles.rowHint, { color: palette.soft }]}>{hint}</Text>
        )}
      </View>
      {children}
    </View>
  );
}

export function Toggle({
  label,
  value,
  onChange,
}: {
  label: string;
  value: boolean;
  onChange: (value: boolean) => void;
}) {
  const { green, fill } = usePalette();
  return (
    <Switch
      accessibilityLabel={label}
      value={value}
      onValueChange={onChange}
      trackColor={{ true: green, false: fill }}
    />
  );
}

export function Stepper({
  label,
  value,
  min,
  max,
  step = 1,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  onChange: (value: number) => void;
}) {
  const palette = usePalette();
  const button = (sign: string, action: string, next: number) => (
    <Press
      label={`${action} ${label}`}
      isDisabled={next < min || next > max}
      onPress={() => onChange(next)}
      style={[styles.stepButton, { backgroundColor: palette.fill }]}
    >
      <Text
        style={[
          styles.stepSign,
          { color: next < min || next > max ? palette.soft : palette.text },
        ]}
      >
        {sign}
      </Text>
    </Press>
  );

  return (
    <View style={styles.stepper}>
      {button('−', 'Decrease', value - step)}
      <Text style={[styles.stepValue, { color: palette.text }]}>{value}</Text>
      {button('+', 'Increase', value + step)}
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: 12 },
  sectionTitle: { fontSize: 20, fontWeight: '700', letterSpacing: -0.4 },
  card: { borderRadius: 22, padding: 16, borderCurve: 'continuous' },
  segmented: {
    flexDirection: 'row',
    borderRadius: 13,
    borderCurve: 'continuous',
    padding: 3,
  },
  thumb: {
    position: 'absolute',
    top: 3,
    bottom: 3,
    left: 3,
    borderRadius: 10,
    borderCurve: 'continuous',
    boxShadow: '0 1px 3px rgba(0,0,0,0.14)',
  },
  segment: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  segmentLabel: { fontSize: 14, fontWeight: '600' },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    minHeight: 60,
    paddingVertical: 10,
  },
  divider: { borderBottomWidth: StyleSheet.hairlineWidth },
  rowText: { flex: 1, gap: 2 },
  rowLabel: { fontSize: 16, fontWeight: '500' },
  rowHint: { fontSize: 13 },
  stepper: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  stepButton: {
    width: 40,
    height: 36,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepSign: { fontSize: 18, fontWeight: '600' },
  stepValue: {
    minWidth: 30,
    textAlign: 'center',
    fontSize: 16,
    fontWeight: '600',
    fontVariant: ['tabular-nums'],
  },
});
