import { useT } from '@/store/settings';
import { router } from 'expo-router';
import { View } from 'react-native';
import { Button, Card, Notice, Screen, Txt } from '@/components/ui';
import { apiErrorMessage } from '@/services/api';
import { useQuiz, useStartTake } from './hooks';
import { LoadingQuiz, QuizError } from './components';

export default function QuizDetailScreen({ id }: { id: number }) {
  const { t } = useT();
  const result = useQuiz(id);
  const start = useStartTake(id);
  const quiz = result.data;
  return (
    <Screen>
      <Button title={t('common.library')} secondary onPress={() => router.replace('/exercises')} />
      {result.isPending ? (
        <LoadingQuiz />
      ) : result.isError ? (
        <QuizError
          error={result.error}
          retry={() => {
            void result.refetch();
          }}
        />
      ) : quiz ? (
        <>
          <Card className="items-center bg-jade-soft py-10">
            <Txt className="text-[72px] leading-[88px] text-jade">问</Txt>
            <Txt variant="label" className="text-jade">
              {quiz.level ?? t('common.ungraded')} · {quiz.hsk_version === '2026' ? 'HSK 2026' : 'HSK 2.0'} ·{' '}
              {t('common.chinese')}
            </Txt>
          </Card>
          <View className="gap-3">
            <Txt variant="title">{quiz.title}</Txt>
            {quiz.topic ? (
              <Txt variant="label" className="text-primary">
                {t('quiz.topicName', { name: quiz.topic.name })}
              </Txt>
            ) : null}
            <Txt variant="small" className="text-muted">
              {quiz.host ? t('quiz.author', { name: quiz.host.user_name }) : t('common.defaultQuiz')}
            </Txt>
            {quiz.summary ? <Txt>{quiz.summary}</Txt> : null}
          </View>
          <View className="flex-row gap-3">
            <Card className="flex-1 items-center p-4">
              <Txt variant="heading">{quiz.questions_count}</Txt>
              <Txt variant="small" className="text-muted">
                {t('quiz.questions')}
              </Txt>
            </Card>
            <Card className="flex-1 items-center p-4">
              <Txt variant="heading">{quiz.score}</Txt>
              <Txt variant="small" className="text-muted">
                {t('quiz.maxPoints')}
              </Txt>
            </Card>
          </View>
          <Txt className="text-muted">{t('quiz.instructions')}</Txt>
          {start.error ? <Notice message={apiErrorMessage(start.error, t)} /> : null}
          <Button
            title={t('quiz.start')}
            loading={start.isPending}
            onPress={() =>
              start.mutate(undefined, {
                onSuccess: (takeId) =>
                  router.replace({ pathname: '/take/[id]', params: { id: String(takeId) } }),
              })
            }
          />
          <Txt variant="heading">{t('quiz.preview')}</Txt>
          {quiz.questions.map((question, index) => (
            <Card key={question.id} className="gap-2 p-4">
              <Txt variant="label" className="text-jade">
                {t('quiz.previewItem', { number: index + 1, count: question.answers.length })}
              </Txt>
              <Txt>{question.content}</Txt>
            </Card>
          ))}
        </>
      ) : null}
    </Screen>
  );
}
