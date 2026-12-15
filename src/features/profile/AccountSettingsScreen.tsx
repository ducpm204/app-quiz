import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';
import { Image } from 'expo-image';
import { useQueryClient } from '@tanstack/react-query';
import { useLocalSearchParams } from 'expo-router';
import { Platform, Share, View } from 'react-native';
import { useEffect, useRef, useState } from 'react';
import { Button, Notice, Txt } from '@/components/ui';
import { useT } from '@/store/settings';
import { useSession } from '@/store/session';
import { LocaleSelect } from '@/components/brand/LocaleSelect';
import { CompanionPicker } from '@/features/auth/CompanionPicker';
import type { MessageKey } from '@/i18n';
import { exportKeys } from './data';
import { PreferenceSettings } from './PreferenceSettings';
import { SettingsNote, SettingsRow, SettingsSection, SettingsShell, ConfirmAction } from './SettingsUI';
import { licenses } from './licenses';

const pages = [
  'edit',
  'learning',
  'chinese',
  'notifications',
  'appearance',
  'language',
  'audio',
  'offline',
  'security',
  'data',
  'help',
  'about',
] as const;
export default function AccountSettingsScreen() {
  const { section: input } = useLocalSearchParams<{ section: string }>();
  const section =
    typeof input === 'string' && pages.includes(input as (typeof pages)[number]) ? input : 'about';
  const { t } = useT();
  const { user, refreshProfile } = useSession();
  const client = useQueryClient();
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<'saved' | 'saveError' | null>(null);
  const [confirmCache, setConfirmCache] = useState(false);
  const [license, setLicense] = useState<string | null>(null);
  const active = useRef(true);
  const pending = useRef(false);
  useEffect(() => {
    active.current = true;
    return () => {
      active.current = false;
    };
  }, []);
  async function run(action: () => Promise<unknown>) {
    if (pending.current) return;
    pending.current = true;
    setBusy(true);
    setStatus(null);
    try {
      const result = await action();
      if (active.current && result !== false) setStatus('saved');
    } catch {
      if (active.current) setStatus('saveError');
    } finally {
      pending.current = false;
      if (active.current) {
        setBusy(false);
        setConfirmCache(false);
      }
    }
  }
  async function exportData() {
    if (!user) throw new Error('Sign-in required');
    const entries = await AsyncStorage.multiGet(exportKeys(user.id));
    const message = JSON.stringify(
      { exportedAt: new Date().toISOString(), profile: user, localData: Object.fromEntries(entries) },
      null,
      2,
    );
    if (Platform.OS === 'web') {
      const url = URL.createObjectURL(new Blob([message], { type: 'application/json' }));
      const link = document.createElement('a');
      link.href = url;
      link.download = 'ghim-hsk-data.json';
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } else {
      const result = await Share.share({ title: 'Ghim HSK', message });
      if (result.action === Share.dismissedAction) return false;
    }
  }
  async function clearCache() {
    if (Platform.OS !== 'web') {
      const disk = await Image.clearDiskCache();
      const memory = await Image.clearMemoryCache();
      if (!disk || !memory) throw new Error('Cache could not be cleared');
    }
    await client.cancelQueries({
      predicate: (query) =>
        ['quizzes', 'quiz', 'dialogues', 'dialogue', 'topics'].includes(String(query.queryKey[0])),
    });
    client.removeQueries({
      predicate: (query) =>
        ['quizzes', 'quiz', 'dialogues', 'dialogue', 'topics'].includes(String(query.queryKey[0])),
    });
  }
  return (
    <SettingsShell
      title={t(section === 'language' ? 'common.language' : (`account.${section}` as MessageKey))}
    >
      {status && <Notice success={status === 'saved'} message={t(`account.${status}`)} />}
      {['learning', 'chinese', 'audio', 'appearance'].includes(section) && (
        <PreferenceSettings section={section} />
      )}
      {section === 'language' && (
        <View className="py-5">
          <LocaleSelect />
        </View>
      )}
      {section === 'edit' && (
        <>
          <SettingsRow
            label={t('profile.name')}
            value={[user?.first_name, user?.last_name].filter(Boolean).join(' ') || t('profile.notSet')}
          />
          <SettingsRow label={t('common.email')} value={user?.email || t('profile.noEmail')} />
          <SettingsRow label={t('profile.phone')} value={user?.mobile || t('profile.notSet')} />
          <SettingsNote>{t('account.editMissing')}</SettingsNote>
          <SettingsSection title={t('profile.companion')}>
            <CompanionPicker />
          </SettingsSection>
        </>
      )}
      {section === 'notifications' && <SettingsNote>{t('account.remindersMissing')}</SettingsNote>}
      {section === 'offline' && (
        <>
          <SettingsNote>{t('account.offlineMissing')}</SettingsNote>
          <SettingsSection title={t('account.clearCache')}>
            <SettingsNote>
              {t(Platform.OS === 'web' ? 'account.cacheWebHint' : 'account.cacheHint')}
            </SettingsNote>
            <Button
              secondary
              title={t('account.clearCache')}
              disabled={busy}
              onPress={() => setConfirmCache(true)}
            />
          </SettingsSection>
        </>
      )}
      {section === 'security' && (
        <>
          <SettingsRow label={t('account.providers')} value={t('account.credentials')} />
          <SettingsSection title={t('account.password')}>
            <SettingsNote>{t('account.securityMissing')}</SettingsNote>
          </SettingsSection>
        </>
      )}
      {section === 'data' && (
        <>
          <SettingsSection title={t('account.sync')}>
            <SettingsNote>{t('account.syncHint')}</SettingsNote>
            <Button
              secondary
              title={t('account.sync')}
              loading={busy}
              disabled={!user}
              onPress={() => void run(refreshProfile)}
            />
          </SettingsSection>
          <SettingsSection title={t('account.export')}>
            <SettingsNote>{t('account.exportHint')}</SettingsNote>
            <Button
              secondary
              title={t('account.export')}
              disabled={!user || busy}
              onPress={() => void run(exportData)}
            />
          </SettingsSection>
          <SettingsSection title={t('account.delete')}>
            <SettingsNote>{t('account.deleteMissing')}</SettingsNote>
          </SettingsSection>
        </>
      )}
      {section === 'help' && (
        <>
          <SettingsSection title={t('account.helpFaq')}>
            <Txt className="py-2 font-body-bold">{t('account.faqGoal')}</Txt>
            <SettingsNote>{t('account.faqGoalAnswer')}</SettingsNote>
            <Txt className="py-2 font-body-bold">{t('account.faqSync')}</Txt>
            <SettingsNote>{t('account.faqSyncAnswer')}</SettingsNote>
          </SettingsSection>
          <SettingsSection title={t('account.contact')}>
            <SettingsNote>{t('account.supportMissing')}</SettingsNote>
          </SettingsSection>
          <SettingsSection title={t('account.rate')}>
            <SettingsNote>{t('account.rateMissing')}</SettingsNote>
          </SettingsSection>
        </>
      )}
      {section === 'about' && (
        <>
          <SettingsRow
            label={t('account.version')}
            value={`${Constants.expoConfig?.version ?? '—'} (${(Platform.OS === 'ios' ? Constants.expoConfig?.ios?.buildNumber : Constants.expoConfig?.android?.versionCode) ?? '—'})`}
          />
          <SettingsSection title={t('account.privacy')}>
            <SettingsNote>{t('account.legalMissing')}</SettingsNote>
          </SettingsSection>
          <SettingsSection title={t('account.terms')}>
            <SettingsNote>{t('account.legalMissing')}</SettingsNote>
          </SettingsSection>
          <SettingsSection title={t('account.licenses')}>
            {licenses.map((item) => (
              <View key={item.name}>
                <SettingsRow
                  label={item.name}
                  value={item.license}
                  onPress={() => setLicense(license === item.name ? null : item.name)}
                />
                {license === item.name && (
                  <Txt variant="small" selectable className="py-3 text-muted">
                    {item.text}
                  </Txt>
                )}
              </View>
            ))}
          </SettingsSection>
        </>
      )}
      {confirmCache && (
        <ConfirmAction
          title={t('account.confirmCache')}
          message={t(Platform.OS === 'web' ? 'account.cacheWebHint' : 'account.cacheHint')}
          busy={busy}
          cancel={() => setConfirmCache(false)}
          confirm={() => void run(clearCache)}
        />
      )}
    </SettingsShell>
  );
}
