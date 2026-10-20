import { useLocalSearchParams } from 'expo-router';
import { Notice, Screen } from '@/components/ui';
import TakeScreen from '@/features/quiz/TakeScreen';
import { routeId } from '@/features/quiz/route';

export default function TakeRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const value = routeId(id);
  return value ? (
    <TakeScreen key={value} id={value} />
  ) : (
    <Screen>
      <Notice message="Đường dẫn lượt làm bài không hợp lệ." />
    </Screen>
  );
}
