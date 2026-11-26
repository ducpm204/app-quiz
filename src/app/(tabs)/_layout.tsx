import { useT } from '@/store/settings';
import { Tabs } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Txt } from '@/components/ui';
import { font, useTheme } from '@/theme';

export default function TabLayout() {
  const { t } = useT();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <Tabs
      initialRouteName="home"
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.muted,
        tabBarStyle: {
          backgroundColor: colors.surface,
          borderTopColor: colors.border,
          height: 72 + insets.bottom,
          paddingTop: 8,
          paddingBottom: Math.max(insets.bottom, 8),
        },
        tabBarLabelStyle: {
          fontFamily: font.bold,
          fontSize: 11,
          lineHeight: 16,
          flexShrink: 0,
        },
      }}
    >
      <Tabs.Screen
        name="home"
        options={{
          title: t('common.browse'),
          tabBarIcon: ({ color }) => <Txt style={{ color, fontSize: 23 }}>学</Txt>,
        }}
      />
      <Tabs.Screen
        name="history"
        options={{
          title: t('common.history'),
          tabBarIcon: ({ color }) => <Txt style={{ color, fontSize: 23 }}>记</Txt>,
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: t('common.account'),
          tabBarIcon: ({ color }) => <Txt style={{ color, fontSize: 23 }}>我</Txt>,
        }}
      />
    </Tabs>
  );
}
