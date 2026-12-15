import { View, Pressable } from 'react-native';
import { Txt, Notice } from '@/components/ui';
import { useState } from 'react';
import { usePreferences } from '@/store/preferences';
import { useT } from '@/store/settings';
import type { MessageKey } from '@/i18n';
import type { Preferences } from '@/services/preferences';
import { useSession } from '@/store/session';
import { useHomeActivity } from '@/features/home/useHomeActivity';
import { SettingsNote, SettingsRow, SettingsSection, SettingsSwitch } from './SettingsUI';

export function PreferenceSettings({ section }: { section: string }) {
  const { t } = useT();
  const { preferences, hydrated, saving, update } = usePreferences();
  const { user } = useSession();
  const daily = useHomeActivity(user?.id);
  const [error, setError] = useState(false);
  async function change(patch: Partial<Preferences>) {
    setError(false);
    try {
      await update(patch);
    } catch {
      setError(true);
    }
  }
  const disabled = !hydrated || saving;
  function choice(key: keyof Preferences, title: MessageKey, values: (number | string)[], labels: string[]) {
    return (
      <SettingsSection title={t(title)}>
        <View accessibilityRole="radiogroup" accessibilityLabel={t(title)}>
          {values.map((value, i) => (
            <Pressable
              key={String(value)}
              accessibilityRole="radio"
              accessibilityLabel={labels[i]}
              accessibilityState={{ checked: preferences[key] === value, disabled }}
              aria-checked={preferences[key] === value}
              disabled={disabled}
              onPress={() => void change({ [key]: value })}
              className="min-h-14 flex-row items-center gap-3 border-b border-border py-3"
            >
              <Txt className="flex-1">{labels[i]}</Txt>
              <Txt className="text-primary" accessible={false}>
                {preferences[key] === value ? '●' : '○'}
              </Txt>
            </Pressable>
          ))}
        </View>
      </SettingsSection>
    );
  }
  return (
    <View>
      <SettingsNote>{t('account.local')}</SettingsNote>
      {error && <Notice message={t('account.saveError')} />}
      {section === 'appearance' &&
        choice(
          'appearance',
          'account.appearance',
          ['light', 'dark', 'system'],
          [t('account.light'), t('account.dark'), t('account.system')],
        )}
      {section === 'learning' && (
        <>
          {choice(
            'level',
            'account.level',
            [1, 2, 3, 4, 5, 6],
            [1, 2, 3, 4, 5, 6].map((level) => `HSK ${level}`),
          )}
          <SettingsSection title={t('account.dailySessions')}>
            {[1, 3, 5].map((goal) => (
              <SettingsRow
                key={goal}
                label={t('home.goalChoice', { count: goal })}
                value={daily.activity.goal === goal ? '✓' : undefined}
                disabled={!daily.ready || daily.saving}
                onPress={() => void daily.changeGoal(goal)}
              />
            ))}
            {daily.error && <Notice message={t('account.saveError')} />}
          </SettingsSection>
          {choice(
            'studyMinutes',
            'account.duration',
            [5, 10, 15, 30],
            [5, 10, 15, 30].map((count) => t('account.minutes', { count })),
          )}
          {choice(
            'reviewHours',
            'account.review',
            [24, 48, 72],
            [24, 48, 72].map((count) => t('account.hours', { count })),
          )}
          <SettingsSection title={t('account.vocabulary')}>
            <SettingsNote>{t('account.vocabularyMissing')}</SettingsNote>
          </SettingsSection>
        </>
      )}
      {section === 'chinese' && (
        <>
          <SettingsRow label={t('account.script')} value={t('account.simplified')} />
          <SettingsNote>{t('account.traditionalMissing')}</SettingsNote>
          {choice(
            'pinyin',
            'account.pinyin',
            ['always', 'demand', 'hidden'],
            [t('account.always'), t('account.demand'), t('account.hidden')],
          )}
          <SettingsSwitch
            label={t('account.tone')}
            value={preferences.toneColors}
            disabled={disabled}
            change={(value) => void change({ toneColors: value })}
          />
        </>
      )}
      {(section === 'audio' || section === 'chinese') && (
        <>
          <SettingsSwitch
            label={t('account.autoplay')}
            value={preferences.autoplay}
            disabled={disabled}
            change={(value) => void change({ autoplay: value })}
          />
          {choice('speed', 'account.speed', [0.5, 0.75, 1, 1.25], ['0.5×', '0.75×', '1×', '1.25×'])}
          <SettingsNote>{t('account.voiceMissing')}</SettingsNote>
        </>
      )}
      {section === 'audio' && (
        <SettingsSection title={t('account.sounds')}>
          <SettingsNote>{t('account.soundsMissing')}</SettingsNote>
        </SettingsSection>
      )}
    </View>
  );
}
