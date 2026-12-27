import * as Haptics from 'expo-haptics';
import { useEffect, type ReactNode } from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  View,
  type TextProps,
} from 'react-native';
import Animated, {
  Easing,
  useAnimatedProps,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Circle, Path } from 'react-native-svg';
import { getPalette, usePalette } from '../theme';
import { EASE_OUT } from '../ui';

const AnimatedPath = Animated.createAnimatedComponent(Path);
const AnimatedCircle = Animated.createAnimatedComponent(Circle);

// The look of all toasts in this app. The library draws the card.
export const look = () => {
  const { toast, toastBorder, toastShadow, text, soft } = getPalette();
  return {
    toast: {
      backgroundColor: toast,
      borderColor: toastBorder,
      borderWidth: 1,
      borderRadius: 24,
      borderCurve: 'continuous',
      boxShadow: toastShadow,
      shadowOpacity: 0,
      elevation: 0,
    },
    toastContent: { padding: 14, gap: 12, alignItems: 'center' },
    textContainer: { gap: 2 },
    title: { color: text, fontSize: 15, fontWeight: '600' },
    description: { color: soft, fontSize: 13, lineHeight: 18, opacity: 1 },
  } as const;
};

// A small toast in the opposite color.
export const pillLook = () => {
  const { toast, toastContent, title } = look();
  const { isDark } = getPalette();
  return {
    toastContainer: { alignSelf: 'center' },
    toast: {
      ...toast,
      backgroundColor: isDark ? '#F4F4F6' : '#17171A',
      borderWidth: 0,
      borderRadius: 999,
    },
    toastContent: {
      ...toastContent,
      paddingVertical: 12,
      paddingHorizontal: 18,
      gap: 8,
    },
    textContainer: { flex: 0 },
    title: { ...title, color: isDark ? '#111113' : '#FFFFFF', fontSize: 14 },
  } as const;
};

export const success = () =>
  Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
export const failure = () =>
  Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);

export function Title({ style, ...props }: TextProps) {
  const { text } = usePalette();
  return (
    <Text
      numberOfLines={1}
      {...props}
      style={[styles.title, { color: text }, style]}
    />
  );
}

export function Sub({ style, ...props }: TextProps) {
  const { soft } = usePalette();
  return (
    <Text
      numberOfLines={1}
      {...props}
      style={[styles.sub, { color: soft }, style]}
    />
  );
}

// A round icon with a soft background in the same color.
export function IconBadge({
  color,
  size = 38,
  children,
}: {
  color: string;
  size?: number;
  children: ReactNode;
}) {
  return (
    <View
      style={[
        styles.center,
        { width: size, height: size, borderRadius: size / 2 },
        { backgroundColor: `${color}22` },
      ]}
    >
      {children}
    </View>
  );
}

// The circle grows, then the line draws itself.
export function DrawnCheck({ size = 38 }: { size?: number }) {
  const { green } = usePalette();
  const circle = useSharedValue(0.6);
  const line = useSharedValue(1);

  useEffect(() => {
    circle.value = withTiming(1, { duration: 260, easing: EASE_OUT });
    line.value = withDelay(
      120,
      withTiming(0, { duration: 280, easing: EASE_OUT })
    );
  }, [circle, line]);

  const grow = useAnimatedStyle(() => ({
    transform: [{ scale: circle.value }],
  }));
  const draw = useAnimatedProps(() => ({
    strokeDashoffset: line.value * 24,
  }));

  return (
    <Animated.View
      style={[
        styles.center,
        { width: size, height: size, borderRadius: size / 2 },
        { backgroundColor: green },
        grow,
      ]}
    >
      <Svg width={size * 0.6} height={size * 0.6} viewBox="0 0 24 24">
        <AnimatedPath
          d="M5 12.5l4.6 4.6L19 7.6"
          stroke="#FFFFFF"
          strokeWidth={3.2}
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeDasharray={24}
          fill="none"
          animatedProps={draw}
        />
      </Svg>
    </Animated.View>
  );
}

export function Spinner({
  size = 22,
  color,
}: {
  size?: number;
  color?: string;
}) {
  const { text, fill } = usePalette();
  const turn = useSharedValue(0);

  useEffect(() => {
    turn.value = withRepeat(
      withTiming(360, { duration: 700, easing: Easing.linear }),
      -1
    );
  }, [turn]);

  const rotate = useAnimatedStyle(() => ({
    transform: [{ rotate: `${turn.value}deg` }],
  }));

  return (
    <Animated.View style={[{ width: size, height: size }, rotate]}>
      <Svg width={size} height={size} viewBox="0 0 24 24">
        <Circle
          cx={12}
          cy={12}
          r={9.5}
          stroke={fill}
          strokeWidth={3}
          fill="none"
        />
        <Path
          d="M12 2.5a9.5 9.5 0 0 1 9.5 9.5"
          stroke={color ?? text}
          strokeWidth={3}
          strokeLinecap="round"
          fill="none"
        />
      </Svg>
    </Animated.View>
  );
}

export function ProgressRing({
  progress,
  size = 46,
  children,
}: {
  // From 0 to 1.
  progress: number;
  size?: number;
  children: ReactNode;
}) {
  const { ui, fill } = usePalette();
  const length = 2 * Math.PI * 21;
  const shown = useSharedValue(progress);

  useEffect(() => {
    shown.value = withTiming(progress, {
      duration: 260,
      easing: Easing.linear,
    });
  }, [shown, progress]);

  const ring = useAnimatedProps(() => ({
    strokeDashoffset: length * (1 - shown.value),
  }));

  return (
    <View style={[styles.center, { width: size, height: size }]}>
      <Svg
        width={size}
        height={size}
        viewBox="0 0 46 46"
        style={StyleSheet.absoluteFill}
      >
        <Circle
          cx={23}
          cy={23}
          r={21}
          stroke={fill}
          strokeWidth={4}
          fill="none"
        />
        <AnimatedCircle
          cx={23}
          cy={23}
          r={21}
          stroke={ui}
          strokeWidth={4}
          strokeLinecap="round"
          strokeDasharray={length}
          fill="none"
          transform="rotate(-90 23 23)"
          animatedProps={ring}
        />
      </Svg>
      {children}
    </View>
  );
}

type ActionProps = {
  label: string;
  onPress: () => void;
  color?: string;
  background?: string;
  isWide?: boolean;
};

// A button inside a toast.
export function Action({
  label,
  onPress,
  color,
  background,
  isWide,
}: ActionProps) {
  const { text, fill } = usePalette();
  return (
    <Pressable
      accessibilityRole="button"
      hitSlop={6}
      onPress={() => {
        Haptics.selectionAsync();
        onPress();
      }}
      style={({ pressed }) => [
        styles.action,
        isWide && styles.wide,
        { backgroundColor: background ?? fill, opacity: pressed ? 0.6 : 1 },
      ]}
    >
      <Text style={[styles.actionLabel, { color: color ?? text }]}>
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  center: { alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 15, fontWeight: '600', letterSpacing: -0.1 },
  sub: { fontSize: 13, lineHeight: 18, fontVariant: ['tabular-nums'] },
  action: {
    height: 34,
    paddingHorizontal: 14,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  wide: { flex: 1, height: 42, borderRadius: 14, borderCurve: 'continuous' },
  actionLabel: { fontSize: 14, fontWeight: '600' },
});
