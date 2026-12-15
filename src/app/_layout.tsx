import '../../global.css';
import { SettingsProvider, useSettings, useT } from '@/store/settings';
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
import { PreferencesProvider, usePreferences } from '@/store/preferences';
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
      <PreferencesProvider>
        <ThemeVars>
          <SettingsProvider>
            <CompanionProvider>
              <AppEntry />
            </CompanionProvider>
          </SettingsProvider>
        </ThemeVars>
      </PreferencesProvider>
    </SafeAreaProvider>
  );
}

function AppEntry() {
  const { t } = useT();
  const { hydrated } = useSettings();
  const { hydrated: preferencesReady } = usePreferences();
  const { companion, loading } = useCompanion();
  const { colors, isDark } = useTheme();
  if (loading || !hydrated || !preferencesReady)
    return (
      <Screen>
        <Brand />
        <ActivityIndicator color={colors.primary} accessibilityLabel={t('app.loadingCompanion')} />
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
  const { t } = useT();
  const { user, loading, restoreError, restore, signOut } = useSession();
  const { colors, isDark } = useTheme();
  if (loading || restoreError)
    return (
      <Screen>
        <StatusBar style={isDark ? 'light' : 'dark'} />
        <Brand />
        <Mascot />
        <Txt variant="heading">{t('app.welcomeBack')}</Txt>
        {restoreError ? (
          <>
            <Notice message={t('app.restoreFailed')} />
            <Button
              title={t('app.reconnect')}
              onPress={() => {
                void restore();
              }}
            />
            <Button
              title={t('app.otherAccount')}
              secondary
              onPress={() => {
                void signOut().catch(() => {});
              }}
            />
          </>
        ) : (
          <ActivityIndicator color={colors.primary} accessibilityLabel={t('app.restoring')} />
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
            <Stack.Screen name="index" options={{ title: 'Ghim HSK' }} />
            <Stack.Screen name="login" options={{ title: `${t('auth.signIn')} · Ghim HSK` }} />
            <Stack.Screen name="register" options={{ title: `${t('auth.signUp')} · Ghim HSK` }} />
          </Stack.Protected>
          <Stack.Protected guard={!!user}>
            <Stack.Screen name="(tabs)" />
            <Stack.Screen name="quiz/create" />
            <Stack.Screen name="quiz/[id]" />
            <Stack.Screen name="take/[id]" />
            <Stack.Screen name="dialogue/[slug]" />
            <Stack.Screen name="account/[section]" />
          </Stack.Protected>
        </Stack>
      </QuizQueryProvider>
    </>
  );
}
