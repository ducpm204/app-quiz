import { useColorScheme } from 'react-native';
import { usePreferences } from '@/store/preferences';

// A quiet green study palette; semantic status colors remain distinct.
const light = {
  bg: '#FCFEF5',
  surface: '#FFFFFF',
  soft: '#F0F5E9',
  ink: '#1C2B22',
  muted: '#536358',
  border: '#D5DFCE',
  nav: '#F1F6EA',
  primary: '#24563E',
  primarySoft: '#E6F1E5',
  jade: '#24563E',
  jadeSoft: '#E6F1E5',
  gold: '#B8860B',
  goldSoft: '#FDF6E3',
  danger: '#B42318',
  onPrimary: '#FFFFFF',
  tone1: '#A52C25',
  tone2: '#986500',
  tone3: '#24563E',
  tone4: '#245FA3',
};
const dark: typeof light = {
  bg: '#111A15',
  surface: '#18231D',
  soft: '#213027',
  ink: '#EDF3E9',
  muted: '#A6B8AA',
  border: '#35483B',
  nav: '#18271E',
  primary: '#9ED4B0',
  primarySoft: '#203B2B',
  jade: '#9ED4B0',
  jadeSoft: '#203B2B',
  gold: '#F2C14E',
  goldSoft: '#3A2C08',
  danger: '#FF7B6E',
  onPrimary: '#11251A',
  tone1: '#FFAAA3',
  tone2: '#F2C14E',
  tone3: '#9ED4B0',
  tone4: '#9CC7FF',
};

export const font = {
  body: 'ManropeMedium',
  bold: 'ManropeBold',
  display: 'ManropeExtraBold',
};
export function useTheme() {
  const system = useColorScheme();
  const { preferences } = usePreferences();
  const isDark =
    preferences.appearance === 'dark' || (preferences.appearance === 'system' && system === 'dark');
  return { colors: isDark ? dark : light, isDark };
}
