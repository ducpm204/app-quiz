import { useT } from '@/store/settings';
import { LocaleSelect } from '@/components/brand/LocaleSelect';
import { Brand, Screen, Txt } from '@/components/ui';
import { CompanionPicker } from './CompanionPicker';

export default function CompanionScreen() {
  const { t } = useT();
  return (
    <Screen>
      <Brand />
      <LocaleSelect />
      <Txt variant="label" className="text-jade">
        {t('companion.tagline')}
      </Txt>
      <Txt variant="title">{t('companion.title')}</Txt>
      <Txt className="text-muted">{t('companion.welcome')}</Txt>
      <CompanionPicker />
      <Txt variant="small" className="text-center text-muted">
        {t('companion.storage')}
      </Txt>
    </Screen>
  );
}
