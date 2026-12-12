import { Image } from 'expo-image';
import { useMemo } from 'react';
import { StyleSheet, View, useWindowDimensions } from 'react-native';
import { useTheme } from './index';

/** The supplied 40px grid is drawn behind content; text keeps full opacity. */
export function StudyBackground() {
  const { width, height } = useWindowDimensions();
  const { colors, isDark } = useTheme();
  const uri = useMemo(() => {
    const grid = isDark ? '#263B2C' : '#E9FFE1';
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${Math.ceil(width)}" height="${Math.ceil(height)}"><defs><pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse"><path d="M0 19.5H40M0 39.5H40M19.5 0V40M39.5 0V40" fill="none" stroke="${grid}"/><g fill="${grid}"><circle cx="20" cy="20" r="1.6"/><circle cx="0" cy="0" r="1.2"/><circle cx="40" cy="0" r="1.2"/><circle cx="0" cy="40" r="1.2"/><circle cx="40" cy="40" r="1.2"/></g></pattern></defs><rect width="100%" height="100%" fill="url(#grid)" opacity="${isDark ? 0.3 : 0.8}"/></svg>`;
    return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
  }, [width, height, isDark]);
  return (
    <View
      pointerEvents="none"
      accessible={false}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      aria-hidden
      style={[StyleSheet.absoluteFill, { backgroundColor: colors.bg }]}
    >
      <Image
        source={{ uri }}
        contentFit="fill"
        cachePolicy="memory"
        accessible={false}
        alt=""
        style={StyleSheet.absoluteFill}
      />
    </View>
  );
}
