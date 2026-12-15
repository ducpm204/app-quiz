import { router, useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { Notice, Txt } from '@/components/ui';
import { useSession } from '@/store/session';
import { useT, useSettings } from '@/store/settings';
import { usePreferences } from '@/store/preferences';
import { LOCALE_META, type MessageKey } from '@/i18n';
import { apiErrorMessage } from '@/services/api';
import { SettingsRow, SettingsSection, SettingsShell, ConfirmAction } from './SettingsUI';

const sections = [
  ['learning', ['learning', 'chinese', 'notifications']],
  ['app', ['language', 'appearance', 'audio', 'offline']],
  ['security', ['edit', 'security', 'data']],
  ['help', ['help', 'about']],
] as const;

export default function ProfileScreen() {
  const { t } = useT();
  const { locale } = useSettings();
  const { preferences } = usePreferences();
  const { user, refreshProfile, signOut } = useSession();
  const [loading, setLoading] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [error, setError] = useState('');
  const active = useRef(false);
  const pending = useRef(false);
  useFocusEffect(
    useCallback(() => {
      active.current = true;
      setLoading(true);
      setError('');
      void refreshProfile()
        .catch((caught) => {
          if (active.current) setError(apiErrorMessage(caught, t));
        })
        .finally(() => {
          if (active.current) setLoading(false);
        });
      return () => {
        active.current = false;
      };
    }, [refreshProfile, t]),
  );
  async function logout() {
    if (pending.current) return;
    pending.current = true;
    setLeaving(true);
    try {
      await signOut();
    } catch {
      if (active.current) {
        setConfirm(false);
        setError(t('profile.logoutFailed'));
      }
    } finally {
      pending.current = false;
      if (active.current) setLeaving(false);
    }
  }
  const name =
    [user?.first_name, user?.last_name].filter(Boolean).join(' ') || user?.user_name || t('account.guest');
  return (
    <SettingsShell title={t('account.title')} back={false}>
      <View className="flex-row items-center gap-4 border-b border-border py-5">
        <View accessible={false} className="h-14 w-14 items-center justify-center rounded-full bg-jade-soft">
          <Txt variant="heading" className="text-jade">
            {[...name][0]?.toUpperCase()}
          </Txt>
        </View>
        <View className="min-w-0 flex-1 gap-1">
          <Txt className="font-body-bold">{name}</Txt>
          <Txt variant="small" className="text-muted">
            {user?.email || t('profile.noEmail')}
          </Txt>
          <Txt variant="small" className="text-muted">
            {t(user ? 'account.member' : 'account.guest')}
          </Txt>
        </View>
        {loading && <ActivityIndicator accessibilityLabel={t('profile.refreshing')} />}
      </View>
      {error && <Notice message={error} />}
      {sections.map(([group, items]) => (
        <SettingsSection key={group} title={t(`account.${group}` as MessageKey)}>
          {items.map((section) => (
            <SettingsRow
              navigation
              key={section}
              label={t(section === 'language' ? 'common.language' : (`account.${section}` as MessageKey))}
              value={
                section === 'language'
                  ? LOCALE_META[locale].nativeName
                  : section === 'appearance'
                    ? t(`account.${preferences.appearance}`)
                    : section === 'learning'
                      ? `HSK ${preferences.level}`
                      : undefined
              }
              onPress={() => router.push({ pathname: '/account/[section]', params: { section } })}
            />
          ))}
        </SettingsSection>
      ))}
      <SettingsSection title={t('account.title')}>
        {user ? (
          <SettingsRow label={t('profile.signOut')} disabled={leaving} onPress={() => setConfirm(true)} />
        ) : (
          <SettingsRow label={t('auth.signIn')} onPress={() => router.replace('/login')} />
        )}
      </SettingsSection>
      {confirm && (
        <ConfirmAction
          title={t('account.signOutTitle')}
          message={t('account.signOutHint')}
          busy={leaving}
          cancel={() => setConfirm(false)}
          confirm={() => void logout()}
        />
      )}
    </SettingsShell>
  );
}
