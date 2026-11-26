import { useT } from '@/store/settings';
import { LocaleSelect } from '@/components/brand/LocaleSelect';
import { router } from 'expo-router';
import { useState } from 'react';
import { CompanionPicker } from './CompanionPicker';
import { useCompanion } from '@/store/companion';
import { COMPANION_NAMES } from '@/services/companion';
import { View } from 'react-native';
import { Brand, Button, Card, Mascot, Screen, Txt } from '@/components/ui';

export default function WelcomeScreen() {
  const { t } = useT();
  const { companion } = useCompanion();
  const [changing, setChanging] = useState(false);
  return (
    <Screen>
      <Brand />
      <LocaleSelect />
      <View className="items-center gap-2 rounded-xl bg-primary-soft p-6">
        <View className="rounded-md bg-surface px-3.5 py-[7px]">
          <Txt variant="label" className="text-primary">
            {t('welcome.intro', { name: COMPANION_NAMES[companion ?? 'ming'] })}
          </Txt>
        </View>
        <Mascot happy size={210} />
        <Txt className="text-center font-body-bold text-[23px] leading-[34px] text-primary">
          {t('welcome.practice')}
        </Txt>
        <Txt variant="small" className="text-muted">
          {t('welcome.daily')}
        </Txt>
      </View>
      <Button
        title={changing ? t('welcome.close') : t('companion.choose')}
        secondary
        onPress={() => setChanging(!changing)}
      />
      {changing ? <CompanionPicker onDone={() => setChanging(false)} /> : null}
      <View className="gap-5">
        <Txt variant="title">{t('welcome.title')}</Txt>
        <Txt className="text-muted">{t('welcome.description')}</Txt>
      </View>
      <Card className="flex-row items-center p-[18px]">
        <Txt className="text-2xl text-jade">好</Txt>
        <View className="flex-1">
          <Txt>{t('welcome.getStarted')}</Txt>
          <Txt variant="small" className="text-muted">
            {t('welcome.saveProgress')}
          </Txt>
        </View>
      </Card>
      <View className="gap-3">
        <Button title={`${t('auth.signUpFree')} →`} onPress={() => router.push('/register')} />
        <Button title={t('welcome.existing')} secondary onPress={() => router.push('/login')} />
      </View>
      <Txt variant="small" className="text-center text-[10px] tracking-[0.5px] text-muted">
        {t('welcome.tagline')}
      </Txt>
    </Screen>
  );
}
