import { useT } from '@/store/settings';
import { useLocalSearchParams } from 'expo-router';
import { Notice, Screen } from '@/components/ui';
import QuizDetailScreen from '@/features/quiz/QuizDetailScreen';
import { routeId } from '@/features/quiz/route';

export default function QuizRoute() {
  const { t } = useT();
  const { id } = useLocalSearchParams<{ id: string }>();
  const value = routeId(id);
  return value ? (
    <QuizDetailScreen key={value} id={value} />
  ) : (
    <Screen>
      <Notice message={t('app.invalidQuiz')} />
    </Screen>
  );
}
