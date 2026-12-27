import { useId } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, {
  Circle,
  Defs,
  G,
  LinearGradient,
  Path,
  RadialGradient,
  Rect,
  Stop,
} from 'react-native-svg';

// Three covers, drawn with a few shapes.
export function Cover({ index, size = 58 }: { index: number; size?: number }) {
  const id = useId().replace(/\W/g, '');
  return (
    <View style={[styles.cover, { width: size, height: size }]}>
      <Svg width={size} height={size} viewBox="0 0 100 100">
        {index === 0 && (
          <>
            <Defs>
              <LinearGradient id={id} x1="0" y1="0" x2="0" y2="1">
                <Stop offset="0" stopColor="#1B1440" />
                <Stop offset="0.55" stopColor="#D2386C" />
                <Stop offset="1" stopColor="#FFB25B" />
              </LinearGradient>
            </Defs>
            <Rect width="100" height="100" fill={`url(#${id})`} />
            <Circle cx="50" cy="60" r="21" fill="#FFE3A8" />
            <Path
              d="M0 70 L34 52 L56 72 L78 56 L100 70 V100 H0 Z"
              fill="#160F33"
            />
          </>
        )}
        {index === 1 && (
          <>
            <Rect width="100" height="100" fill="#0E5C4A" />
            <G fill="none" stroke="#F4E9CD" strokeWidth="5">
              <Circle cx="50" cy="50" r="12" />
              <Circle cx="50" cy="50" r="26" />
              <Circle cx="50" cy="50" r="40" />
              <Circle cx="50" cy="50" r="54" />
            </G>
            <Rect x="50" width="50" height="100" fill="#0E5C4A" />
            <Circle cx="50" cy="50" r="5" fill="#FF7A45" />
          </>
        )}
        {index === 2 && (
          <>
            <Defs>
              <RadialGradient id={id} cx="0.3" cy="0.25" r="0.9">
                <Stop offset="0" stopColor="#D8F0FF" />
                <Stop offset="0.45" stopColor="#3B8BEB" />
                <Stop offset="1" stopColor="#06173D" />
              </RadialGradient>
            </Defs>
            <Rect width="100" height="100" fill="#050B1D" />
            <Circle cx="50" cy="52" r="34" fill={`url(#${id})`} />
            <Circle cx="82" cy="20" r="2" fill="#FFFFFF" />
            <Circle cx="16" cy="30" r="1.5" fill="#FFFFFF" />
            <Circle cx="24" cy="86" r="1.5" fill="#FFFFFF" />
          </>
        )}
      </Svg>
    </View>
  );
}

export function Avatar({
  initials,
  colors,
  size = 44,
}: {
  initials: string;
  colors: [string, string];
  size?: number;
}) {
  const id = useId().replace(/\W/g, '');
  return (
    <View style={[styles.avatar, { width: size, height: size }]}>
      <Svg style={StyleSheet.absoluteFill} viewBox="0 0 44 44">
        <Defs>
          <LinearGradient id={id} x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0" stopColor={colors[0]} />
            <Stop offset="1" stopColor={colors[1]} />
          </LinearGradient>
        </Defs>
        <Circle cx="22" cy="22" r="22" fill={`url(#${id})`} />
      </Svg>
      <Text style={[styles.initials, { fontSize: size * 0.36 }]}>
        {initials}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  cover: { borderRadius: 13, borderCurve: 'continuous', overflow: 'hidden' },
  avatar: { alignItems: 'center', justifyContent: 'center' },
  initials: { color: '#FFFFFF', fontWeight: '700' },
});
