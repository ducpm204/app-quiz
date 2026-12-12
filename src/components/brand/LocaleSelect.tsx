import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { Notice, Txt } from '@/components/ui';
import { LOCALE_META, LOCALES, localeTag, type Locale } from '@/i18n';
import { useSettings, useT } from '@/store/settings';

export function LocaleSelect() {
  const { t } = useT();
  const { locale, hydrated, saving, update } = useSettings();
  const [error, setError] = useState(false);
  if (!hydrated) return null;

  async function select(next: Locale) {
    setError(false);
    try {
      await update({ locale: next });
    } catch {
      setError(true);
    }
  }

  return (
    <View className="gap-2">
      <Txt variant="label">{t('common.language')}</Txt>
      <View
        accessibilityRole="radiogroup"
        accessibilityLabel={t('common.language')}
        className="flex-row flex-wrap gap-2"
      >
        {LOCALES.map((option) => (
          <Pressable
            key={option}
            accessibilityRole="radio"
            accessibilityLanguage={localeTag(option)}
            accessibilityState={{ checked: locale === option, disabled: saving }}
            aria-checked={locale === option}
            disabled={saving}
            onPress={() => void select(option)}
            className={
              'min-h-12 justify-center rounded-base border px-4 py-2 ' +
              (locale === option ? 'border-primary bg-primary-soft' : 'border-border bg-surface')
            }
          >
            <Txt variant="label" className={locale === option ? 'text-primary' : 'text-muted'}>
              {LOCALE_META[option].nativeName}
            </Txt>
          </Pressable>
        ))}
      </View>
      {error ? <Notice message={t('common.languageError')} /> : null}
    </View>
  );
}
