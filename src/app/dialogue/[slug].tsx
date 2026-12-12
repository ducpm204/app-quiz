import { useLocalSearchParams } from 'expo-router';
import LessonScreen from '@/features/dialogue/LessonScreen';

export default function DialogueRoute() {
  const { slug } = useLocalSearchParams<{ slug: string | string[] }>();
  return <LessonScreen key={String(slug)} slug={Array.isArray(slug) ? slug[0] : (slug ?? '')} />;
}
