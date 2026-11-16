import '../../global.css';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { ActivityIndicator } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { Brand, Button, Mascot, Notice, Screen, Txt } from '@/components/ui';
import { SessionProvider, useSession } from '@/store/session';
import { useTheme } from '@/theme';
import { ThemeVars } from '@/theme/ThemeVars';
import { QuizQueryProvider } from '@/store/query';
import { CompanionProvider, useCompanion } from '@/store/companion';
import CompanionScreen from '@/features/auth/CompanionScreen';

void SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    ManropeMedium: require('@/assets/fonts/Manrope-Medium.ttf'),
    ManropeBold: require('@/assets/fonts/Manrope-Bold.ttf'),
    ManropeExtraBold: require('@/assets/fonts/Manrope-ExtraBold.ttf'),
  });
  useEffect(() => {
    if (fontsLoaded || fontError) void SplashScreen.hideAsync();
  }, [fontsLoaded, fontError]);
  if (!fontsLoaded && !fontError) return null;
  return (
    <SafeAreaProvider>
      <ThemeVars>
        <CompanionProvider>
          <AppEntry />
        </CompanionProvider>
      </ThemeVars>
    </SafeAreaProvider>
  );
}

function AppEntry() {
  const { companion, loading } = useCompanion();
  const { colors, isDark } = useTheme();
  if (loading)
    return (
      <Screen>
        <Brand />
        <ActivityIndicator color={colors.primary} accessibilityLabel="Đang tải bạn đồng hành" />
      </Screen>
    );
  return (
    <>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      {companion ? (
        <SessionProvider>
          <Navigator />
        </SessionProvider>
      ) : (
        <CompanionScreen />
      )}
    </>
  );
}

function Navigator() {
  const { user, loading, restoreError, restore, signOut } = useSession();
  const { colors, isDark } = useTheme();
  if (loading || restoreError)
    return (
      <Screen>
        <StatusBar style={isDark ? 'light' : 'dark'} />
        <Brand />
        <Mascot />
        <Txt variant="heading">Chào bạn, 好久不见!</Txt>
        {restoreError ? (
          <>
            <Notice message={restoreError} />
            <Button
              title="Thử kết nối lại"
              onPress={() => {
                void restore();
              }}
            />
            <Button
              title="Đăng nhập tài khoản khác"
              secondary
              onPress={() => {
                void signOut().catch(() => {});
              }}
            />
          </>
        ) : (
          <ActivityIndicator color={colors.primary} accessibilityLabel="Đang khôi phục phiên đăng nhập" />
        )}
      </Screen>
    );
  return (
    <>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <QuizQueryProvider key={user?.id ?? 'guest'}>
        <Stack
          screenOptions={{
            headerShown: false,
            contentStyle: { backgroundColor: colors.bg },
          }}
        >
          <Stack.Protected guard={!user}>
            <Stack.Screen name="index" options={{ title: 'Quiz ZH' }} />
            <Stack.Screen name="login" options={{ title: 'Đăng nhập · Quiz ZH' }} />
            <Stack.Screen name="register" options={{ title: 'Tạo tài khoản · Quiz ZH' }} />
          </Stack.Protected>
          <Stack.Protected guard={!!user}>
            <Stack.Screen name="(tabs)" />
            <Stack.Screen name="quiz/create" />
            <Stack.Screen name="quiz/[id]" />
            <Stack.Screen name="take/[id]" />
          </Stack.Protected>
        </Stack>
      </QuizQueryProvider>
    </>
  );
}
