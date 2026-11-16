import { ActivityIndicator, Pressable, View } from 'react-native';
import { router } from 'expo-router';
import { Button, Card, Notice, Txt } from '@/components/ui';
import {
  HSK_LEVELS,
  HSK_2026_LEVELS,
  type HskLevel,
  type HskVersion,
  type QuizSummary,
} from '@/services/api';
import { useTheme } from '@/theme';

export function LoadingQuiz() {
  const { colors } = useTheme();
  return (
    <View className="items-center gap-3 py-10">
      <ActivityIndicator color={colors.primary} />
      <Txt className="text-muted">Đang tải bài luyện tập…</Txt>
    </View>
  );
}
export function QuizError({ error, retry }: { error: unknown; retry: () => void }) {
  return (
    <View className="gap-3">
      <Notice message={error instanceof Error ? error.message : 'Chưa thể tải nội dung.'} />
      <Button title="Thử lại" secondary onPress={retry} />
    </View>
  );
}
export function LevelFilter({
  value,
  version = '2.0',
  onChange,
}: {
  value?: HskLevel;
  version?: HskVersion;
  onChange: (level?: HskLevel) => void;
}) {
  return (
    <View className="flex-row flex-wrap gap-2">
      {[undefined, ...(version === '2026' ? HSK_2026_LEVELS : HSK_LEVELS)].map((level) => (
        <Pressable
          key={level ?? 'all'}
          accessibilityRole="button"
          accessibilityState={{ selected: level === value }}
          aria-pressed={level === value}
          onPress={() => onChange(level)}
          className={
            'min-h-11 min-w-14 items-center justify-center rounded-pill border px-3 py-2 ' +
            (level === value ? 'border-primary bg-primary-soft' : 'border-border bg-surface')
          }
        >
          <Txt variant="label" className={level === value ? 'text-primary' : 'text-muted'}>
            {level === 'HSK0' ? 'Cấp 0 · Nhập môn' : (level ?? 'Tất cả')}
          </Txt>
        </Pressable>
      ))}
    </View>
  );
}
const glyphs = ['学', '文', '问', '知'];
export function QuizCard({ quiz }: { quiz: QuizSummary }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Mở bài luyện ${quiz.title}`}
      onPress={() => router.push({ pathname: '/quiz/[id]', params: { id: String(quiz.id) } })}
      className="active:opacity-80"
    >
      <Card className="gap-4 p-5">
        <View className="flex-row items-start gap-4">
          <View className="h-16 w-16 items-center justify-center rounded-base bg-jade-soft">
            <Txt className="text-[32px] leading-10 text-jade">{glyphs[quiz.id % glyphs.length]}</Txt>
          </View>
          <View className="min-w-0 flex-1 gap-1">
            <Txt variant="label" className="text-primary">
              {quiz.level ?? 'TỰ DO'} · {quiz.hsk_version === '2026' ? '2026 · ' : ''}
              {quiz.questions_count} CÂU
            </Txt>
            <Txt variant="heading">{quiz.title}</Txt>
            {quiz.topic ? (
              <Txt variant="small" className="text-muted">
                {quiz.topic.name}
              </Txt>
            ) : null}
          </View>
        </View>
        {quiz.summary ? (
          <Txt numberOfLines={2} className="text-muted">
            {quiz.summary}
          </Txt>
        ) : null}
        <View className="flex-row items-center justify-between gap-3 border-t border-border pt-3">
          <Txt variant="small" className="flex-1 text-muted">
            {quiz.host ? `Bởi ${quiz.host.user_name}` : 'Quiz mặc định'}
          </Txt>
          <Txt variant="label" className="text-primary">
            Luyện ngay →
          </Txt>
        </View>
      </Card>
    </Pressable>
  );
}
