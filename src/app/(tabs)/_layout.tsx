import { useT } from '@/store/settings';
import { Tabs } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { font, useTheme } from '@/theme';
import { Icon } from '@/features/dialogue/Icon';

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
          backgroundColor: colors.nav,
          borderTopColor: colors.border,
          height: 64 + insets.bottom,
          paddingTop: 8,
          paddingBottom: Math.max(insets.bottom, 8),
        },
        tabBarLabelStyle: {
          fontFamily: font.bold,
          fontSize: 11,
          lineHeight: 18,
          flexShrink: 0,
        },
      }}
    >
      <Tabs.Screen
        name="home"
        options={{
          title: t('common.home'),
          tabBarIcon: ({ color }) => <Icon name="home" color={String(color)} size={23} />,
        }}
      />
      <Tabs.Screen
        name="exercises"
        options={{
          title: t('common.exercises'),
          tabBarIcon: ({ color }) => <Icon name="exercises" color={String(color)} size={23} />,
        }}
      />
      <Tabs.Screen
        name="search"
        options={{
          title: t('home.search'),
          tabBarIcon: ({ color }) => <Icon name="search" color={String(color)} size={23} />,
        }}
      />
      <Tabs.Screen
        name="dialogues"
        options={{
          title: t('dialogue.tab'),
          tabBarIcon: ({ color }) => <Icon name="book" color={String(color)} size={23} />,
        }}
      />
      <Tabs.Screen
        name="history"
        options={{
          title: t('common.history'),
          tabBarIcon: ({ color }) => <Icon name="history" color={String(color)} size={23} />,
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: t('common.account'),
          tabBarIcon: ({ color }) => <Icon name="user" color={String(color)} size={23} />,
        }}
      />
    </Tabs>
  );
}
