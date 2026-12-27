import { createContext, useContext, type ReactNode } from 'react';
import { useColorScheme } from 'react-native';
import type { ToastTheme } from 'react-native-sonner-toasts';

const light = {
  isDark: false,
  background: '#F3F3F6',
  card: '#FFFFFF',
  text: '#111113',
  soft: '#686873',
  fill: '#ECECF0',
  line: '#E3E3E9',
  toast: '#FFFFFF',
  toastBorder: 'rgba(17,17,19,0.09)',
  toastShadow: '0 1px 2px rgba(0,0,0,0.06), 0 16px 40px rgba(0,0,0,0.2)',
  ui: '#0A6CFF',
  js: '#E5680B',
  green: '#12954A',
  red: '#E0303A',
  amber: '#C27803',
};

export type Palette = typeof light;

const dark: Palette = {
  isDark: true,
  background: '#0A0A0C',
  card: '#17171A',
  text: '#F4F4F6',
  soft: '#9C9CA8',
  fill: '#27272C',
  line: '#2A2A30',
  toast: '#1E1E22',
  toastBorder: 'rgba(255,255,255,0.11)',
  toastShadow: '0 14px 34px rgba(0,0,0,0.55)',
  ui: '#5AA2FF',
  js: '#FF9A4D',
  green: '#35C871',
  red: '#FF5A62',
  amber: '#F2B13C',
};

const PaletteContext = createContext(light);

// `toast()` runs outside of React, so the colors are here too.
let current = light;
export const getPalette = () => current;

export const usePalette = () => useContext(PaletteContext);

export function ThemeProvider({
  theme,
  children,
}: {
  theme: ToastTheme;
  children: ReactNode;
}) {
  const system = useColorScheme();
  const isDark = theme === 'system' ? system === 'dark' : theme === 'dark';
  current = isDark ? dark : light;

  return <PaletteContext value={current}>{children}</PaletteContext>;
}
