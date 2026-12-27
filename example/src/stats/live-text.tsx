import { TextInput, type TextStyle, type StyleProp } from 'react-native';
import Animated, {
  useAnimatedProps,
  type SharedValue,
} from 'react-native-reanimated';

const AnimatedTextInput = Animated.createAnimatedComponent(TextInput);

// A number that changes on the UI thread, without React.
export function LiveNumber({
  value,
  label,
  suffix = '',
  style,
}: {
  value: SharedValue<number>;
  label: string;
  suffix?: string;
  style?: StyleProp<TextStyle>;
}) {
  const animatedProps = useAnimatedProps(() => {
    const text = `${Math.round(value.value)}${suffix}`;
    return { text, defaultValue: text };
  });

  return (
    <AnimatedTextInput
      accessibilityLabel={label}
      editable={false}
      pointerEvents="none"
      underlineColorAndroid="transparent"
      defaultValue="0"
      animatedProps={animatedProps}
      style={[{ padding: 0, fontVariant: ['tabular-nums'] }, style]}
    />
  );
}
