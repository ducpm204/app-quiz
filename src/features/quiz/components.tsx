import { useT } from '@/store/settings';
import { ActivityIndicator, Pressable, View } from 'react-native';
import { router } from 'expo-router';
import { Button, Card, Notice, Txt } from '@/components/ui';
import {
  apiErrorMessage,
  HSK_LEVELS,
  HSK_2026_LEVELS,
  type HskLevel,
  type HskVersion,
  type QuizSummary,
} from '@/services/api';
import { useTheme } from '@/theme';
import type { ReactNode } from 'react';
import type { useQuizzes } from './hooks';

export function LoadingQuiz() {
  const { t } = useT();
  const { colors } = useTheme();
  return (
    <View className="items-center gap-3 py-10">
      <ActivityIndicator color={colors.primary} />
      <Txt className="text-muted">{t('quiz.loading')}</Txt>
    </View>
  );
}
export function QuizError({ error, retry }: { error: unknown; retry: () => void }) {
  const { t } = useT();
  return (
    <View className="gap-3">
      <Notice message={apiErrorMessage(error, t, 'quiz.loadFailed')} />
      <Button title={t('common.retry')} secondary onPress={retry} />
    </View>
  );
}

export function QuizResults({
  result,
  page,
  onPageChange,
  empty,
}: {
  result: ReturnType<typeof useQuizzes>;
  page: number;
  onPageChange: (page: number) => void;
  empty: ReactNode;
}) {
  const { t } = useT();
  if (result.isPending) return <LoadingQuiz />;
  if (result.isError) return <QuizError error={result.error} retry={() => void result.refetch()} />;
  if (!result.data.data.length) return empty;

  return (
    <View className="gap-4">
      {result.data.data.map((quiz) => (
        <QuizCard key={quiz.id} quiz={quiz} />
      ))}
      <View className="flex-row items-center justify-between gap-3">
        <Button
          title={t('common.previous')}
          secondary
          disabled={page <= 1}
          onPress={() => onPageChange(page - 1)}
        />
        <Txt variant="small">
          {page}/{result.data.meta.last_page}
        </Txt>
        <Button
          title={t('common.next')}
          secondary
          disabled={page >= result.data.meta.last_page}
          onPress={() => onPageChange(page + 1)}
        />
      </View>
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
  const { t } = useT();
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
            'min-h-12 min-w-14 items-center justify-center rounded-base border px-3 py-2 ' +
            (level === value ? 'border-primary bg-primary-soft' : 'border-border bg-surface')
          }
        >
          <Txt variant="label" className={level === value ? 'text-primary' : 'text-muted'}>
            {level === 'HSK0' ? t('quiz.introLevel') : (level ?? t('common.all'))}
          </Txt>
        </Pressable>
      ))}
    </View>
  );
}
const glyphs = ['学', '文', '问', '知'];
export function QuizCard({ quiz }: { quiz: QuizSummary }) {
  const { t } = useT();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={t('quiz.open', { title: quiz.title })}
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
              {quiz.level ?? t('common.ungraded')} · {quiz.hsk_version === '2026' ? '2026 · ' : ''}
              {t('common.questionCount', { count: quiz.questions_count })}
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
            {quiz.host ? t('quiz.author', { name: quiz.host.user_name }) : t('common.defaultQuiz')}
          </Txt>
          <Txt variant="label" className="text-primary">
            {t('quiz.practiceNow')}
          </Txt>
        </View>
      </Card>
    </Pressable>
  );
}
