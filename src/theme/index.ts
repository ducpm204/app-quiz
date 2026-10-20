import { useColorScheme } from 'react-native';

// Rice-paper, ink, China red and jade from hatsukai-zh/src/theme/colors.ts.
const light = {
  bg: '#FBF7F0',
  surface: '#FFFFFF',
  soft: '#F3ECE0',
  ink: '#1F1A17',
  muted: '#71655B',
  border: '#E8DFD3',
  primary: '#C8102E',
  primarySoft: '#FDECEE',
  jade: '#0E7C61',
  jadeSoft: '#E3F4EE',
  gold: '#B8860B',
  goldSoft: '#FDF6E3',
  danger: '#B42318',
  onPrimary: '#FFFFFF',
};
const dark: typeof light = {
  bg: '#120D0B',
  surface: '#1C1513',
  soft: '#2A201C',
  ink: '#F7EFE6',
  muted: '#B5A79A',
  border: '#33261F',
  primary: '#FF5A6A',
  primarySoft: '#3D0A12',
  jade: '#3FD3A2',
  jadeSoft: '#0B3A2D',
  gold: '#F2C14E',
  goldSoft: '#3A2C08',
  danger: '#FF7B6E',
  onPrimary: '#120D0B',
};

export const font = {
  body: 'ManropeMedium',
  bold: 'ManropeBold',
  display: 'ManropeExtraBold',
};
export function useTheme() {
  const isDark = useColorScheme() === 'dark';
  return { colors: isDark ? dark : light, isDark };
}
