import { StyleSheet } from 'react-native';

const createTheme = (colors: {
  toast: string;
  border: string;
  title: string;
  description: string;
  closeIcon: string;
}) =>
  StyleSheet.create({
    toast: { backgroundColor: colors.toast },
    border: { borderWidth: 1, borderColor: colors.border },
    title: { color: colors.title },
    description: { color: colors.description },
    closeIcon: { color: colors.closeIcon },
  });

export type Theme = ReturnType<typeof createTheme>;

export const themes = {
  light: createTheme({
    toast: '#FFFFFF',
    border: '#EDEDED',
    title: '#171717',
    description: '#171717',
    closeIcon: '#A3A3A3',
  }),
  dark: createTheme({
    toast: '#000000',
    border: '#333333',
    title: '#FFFFFF',
    description: '#EBEBF5',
    closeIcon: '#8E8E93',
  }),
};
