import { useT } from '@/store/settings';
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { Brand, Button, Card, Screen, Txt } from '@/components/ui';
import { useTakeHistory } from './hooks';
import { LoadingQuiz, QuizError } from './components';

export default function HistoryScreen() {
  const { t } = useT();
  const [page, setPage] = useState(1);
  const result = useTakeHistory(page);
  return (
    <Screen>
      <Brand />
      <View className="gap-2">
        <Txt variant="label" className="text-jade">
          {t('history.tagline')}
        </Txt>
        <Txt variant="title">{t('history.title')}</Txt>
        <Txt className="text-muted">{t('history.description')}</Txt>
      </View>
      <Button
        title={t('history.refresh')}
        secondary
        onPress={() => {
          void result.refetch();
        }}
      />
      {result.isPending ? (
        <LoadingQuiz />
      ) : result.isError ? (
        <QuizError
          error={result.error}
          retry={() => {
            void result.refetch();
          }}
        />
      ) : result.data.data.length ? (
        <>
          {result.data.data.map((take) => (
            <Pressable
              key={take.id}
              accessibilityRole="button"
              accessibilityLabel={t(take.finished_at ? 'history.openResult' : 'history.resumeQuiz', {
                title: take.quiz.title,
              })}
              onPress={() => router.push({ pathname: '/take/[id]', params: { id: String(take.id) } })}
            >
              <Card>
                <Txt variant="label" className={take.finished_at ? 'text-jade' : 'text-gold'}>
                  {take.finished_at ? t('history.finished') : t('history.inProgress')}
                </Txt>
                <Txt variant="heading">{take.quiz.title}</Txt>
                <View className="flex-row items-center justify-between gap-3">
                  <Txt variant="small" className="text-muted">
                    {take.finished_at
                      ? `${t('common.correctCount', { correct: take.correct_count, total: take.total_questions })} · ${t('common.score', { score: take.score, max: take.max_score })}`
                      : t('common.savedCount', {
                          answered: take.answered_count,
                          total: take.total_questions,
                        })}
                  </Txt>
                  <Txt variant="label" className="text-primary">
                    {take.finished_at ? t('history.view') : t('history.resume')}
                  </Txt>
                </View>
              </Card>
            </Pressable>
          ))}
          <View className="flex-row items-center justify-between gap-3">
            <Button
              title={t('common.previous')}
              secondary
              disabled={page <= 1}
              onPress={() => setPage((p) => p - 1)}
            />
            <Txt variant="small">
              {page}/{result.data.meta.last_page}
            </Txt>
            <Button
              title={t('common.next')}
              secondary
              disabled={page >= result.data.meta.last_page}
              onPress={() => setPage((p) => p + 1)}
            />
          </View>
        </>
      ) : (
        <Card>
          <Txt variant="heading">{t('history.empty')}</Txt>
          <Txt className="text-muted">{t('history.emptyHint')}</Txt>
          <Button title={t('history.browse')} onPress={() => router.navigate('/exercises')} />
        </Card>
      )}
    </Screen>
  );
}
