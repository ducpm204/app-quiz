import { useT } from '@/store/settings';
import { useLocalSearchParams } from 'expo-router';
import { Notice, Screen } from '@/components/ui';
import TakeScreen from '@/features/quiz/TakeScreen';
import { routeId } from '@/features/quiz/route';

export default function TakeRoute() {
  const { t } = useT();
  const { id } = useLocalSearchParams<{ id: string }>();
  const value = routeId(id);
  return value ? (
    <TakeScreen key={value} id={value} />
  ) : (
    <Screen>
      <Notice message={t('app.invalidTake')} />
    </Screen>
  );
}
