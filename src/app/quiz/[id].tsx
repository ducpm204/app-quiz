import { useLocalSearchParams } from 'expo-router';
import { Notice, Screen } from '@/components/ui';
import QuizDetailScreen from '@/features/quiz/QuizDetailScreen';
import { routeId } from '@/features/quiz/route';

export default function QuizRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const value = routeId(id);
  return value ? (
    <QuizDetailScreen key={value} id={value} />
  ) : (
    <Screen>
      <Notice message="Đường dẫn quiz không hợp lệ." />
    </Screen>
  );
}
