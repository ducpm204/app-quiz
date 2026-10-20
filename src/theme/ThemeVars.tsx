import { vars } from 'nativewind';
import type { PropsWithChildren } from 'react';
import { View } from 'react-native';

import { useTheme } from './index';
import { themeVariables } from './variables';

export function ThemeVars({ children }: PropsWithChildren) {
  const { colors } = useTheme();
  return (
    <View className="flex-1 bg-bg" style={vars(themeVariables(colors))}>
      {children}
    </View>
  );
}
