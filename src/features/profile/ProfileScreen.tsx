import { useT } from '@/store/settings';
import { LocaleSelect } from '@/components/brand/LocaleSelect';
import { useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { Brand, Button, Card, Mascot, Notice, Screen, Txt } from '@/components/ui';
import { ApiError } from '@/services/api';
import { useSession } from '@/store/session';
import { useTheme } from '@/theme';
import { CompanionPicker } from '@/features/auth/CompanionPicker';

export default function ProfileScreen() {
  const { t } = useT();
  const { user, refreshProfile, signOut } = useSession();
  const { colors } = useTheme();
  const [loading, setLoading] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [error, setError] = useState<ApiError | 'profile.loadFailed' | 'profile.logoutFailed' | null>(null);
  const active = useRef(true);
  const reload = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      await refreshProfile();
    } catch (caught) {
      if (active.current) setError(caught instanceof ApiError ? caught : 'profile.loadFailed');
    } finally {
      if (active.current) setLoading(false);
    }
  }, [refreshProfile]);
  useFocusEffect(
    useCallback(() => {
      active.current = true;
      void reload();
      return () => {
        active.current = false;
      };
    }, [reload]),
  );

  async function logout() {
    setLeaving(true);
    try {
      await signOut();
    } catch {
      if (active.current) setError('profile.logoutFailed');
    } finally {
      if (active.current) setLeaving(false);
    }
  }

  return (
    <Screen>
      <Brand />
      <Txt variant="title">{t('profile.title')}</Txt>
      <Card className="items-center gap-2.5">
        <Mascot happy size={124} />
        <Txt variant="heading">{user?.first_name || user?.user_name}</Txt>
        <View className="rounded-md bg-jade-soft px-3.5 py-[7px]">
          <Txt variant="label" className="text-jade">
            {t('profile.welcome')}
          </Txt>
        </View>
        <Txt variant="small" className="text-muted">
          {user?.email || t('profile.noEmail')}
        </Txt>
      </Card>
      <Card>
        <Txt variant="heading">{t('profile.companion')}</Txt>
        <CompanionPicker />
      </Card>
      <Card>
        <LocaleSelect />
      </Card>
      {error ? <Notice message={error instanceof ApiError ? error.localizedMessage(t) : t(error)} /> : null}
      <View className="flex-row items-center justify-between gap-3">
        <Txt variant="heading">{t('profile.details')}</Txt>
        {loading ? (
          <ActivityIndicator color={colors.primary} accessibilityLabel={t('profile.refreshing')} />
        ) : null}
      </View>
      <Card>
        <ProfileRow label={t('common.username')} value={user?.user_name} />
        <ProfileRow
          label={t('profile.name')}
          value={[user?.first_name, user?.last_name].filter(Boolean).join(' ')}
        />
        <ProfileRow label={t('common.email')} value={user?.email} />
        <ProfileRow label={t('profile.phone')} value={user?.mobile} />
        <ProfileRow label={t('profile.joined')} value={user?.created_at} />
      </Card>
      <Button
        title={t('profile.refresh')}
        secondary
        loading={loading}
        disabled={leaving}
        onPress={() => {
          void reload();
        }}
      />
      <Button
        title={t('profile.signOut')}
        loading={leaving}
        disabled={loading}
        onPress={() => {
          void logout();
        }}
      />
      <Txt variant="small" className="text-center text-muted">
        {t('profile.farewell')}
      </Txt>
    </Screen>
  );
}

function ProfileRow({ label, value }: { label: string; value?: string | null }) {
  const { t } = useT();
  return (
    <View className="gap-1">
      <Txt variant="small" className="text-muted">
        {label}
      </Txt>
      <Txt selectable className="font-body-bold">
        {value || t('profile.notSet')}
      </Txt>
    </View>
  );
}
