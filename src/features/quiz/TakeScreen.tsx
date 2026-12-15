import { useT } from '@/store/settings';
import { router } from 'expo-router';
import { usePreventRemove } from 'expo-router/react-navigation';
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { Button, Card, Mascot, Notice, Screen, Txt } from '@/components/ui';
import { apiErrorMessage, type TakeDetail } from '@/services/api';
import { LoadingQuiz, QuizError } from './components';
import { questionOutcome, reviewQuestions, type ReviewFilter } from './review';
import { useTake } from './hooks';

export default function TakeScreen({ id }: { id: number }) {
  const { t } = useT();
  const { result, answer, finish } = useTake(id);
  const [index, setIndex] = useState(0);
  const [confirmFinish, setConfirmFinish] = useState(false);
  const take = result.data;
  const busy = answer.isPending || finish.isPending;
  usePreventRemove(busy, () => {});
  if (result.isPending)
    return (
      <Screen>
        <LoadingQuiz />
      </Screen>
    );
  if (result.isError)
    return (
      <Screen>
        <Button title={t('common.library')} secondary onPress={() => router.replace('/exercises')} />
        <QuizError
          error={result.error}
          retry={() => {
            void result.refetch();
          }}
        />
      </Screen>
    );
  if (!take) return null;
  if (take.finished_at) return <TakeResult take={take} />;
  const current = Math.min(index, take.questions.length - 1);
  const question = take.questions[current];
  const answered = take.questions.filter((q) => q.selected_answer_id !== null).length;
  return (
    <Screen key={question.id}>
      <Button
        title={t('take.pause')}
        secondary
        disabled={busy}
        onPress={() => router.replace('/exercises')}
      />
      <View className="gap-2">
        <Txt variant="label" className="text-jade">
          {t('take.selfPaced')}
        </Txt>
        <Txt variant="heading">{take.quiz.title}</Txt>
        <Txt variant="small" className="text-muted">
          {t('take.progress', { answered, total: take.total_questions })}
        </Txt>
      </View>
      <View
        accessibilityRole="progressbar"
        accessibilityValue={{ min: 0, max: take.total_questions, now: answered }}
        aria-valuemin={0}
        aria-valuemax={take.total_questions}
        aria-valuenow={answered}
        accessibilityLabel={t('take.answeredCount')}
        className="h-2 overflow-hidden rounded-base bg-border"
      >
        <View className="h-full bg-jade" style={{ width: `${(answered / take.total_questions) * 100}%` }} />
      </View>
      <View className="flex-row flex-wrap gap-2">
        {take.questions.map((q, i) => (
          <Pressable
            key={q.id}
            accessibilityRole="button"
            accessibilityLabel={t(q.selected_answer_id !== null ? 'take.answeredQuestion' : 'take.question', {
              number: i + 1,
            })}
            accessibilityState={{ selected: current === i, disabled: busy }}
            aria-pressed={current === i}
            disabled={busy}
            onPress={() => {
              setIndex(i);
              answer.reset();
            }}
            className={
              'h-12 min-w-12 items-center justify-center rounded-base border px-2 ' +
              (current === i
                ? 'border-primary bg-primary-soft'
                : q.selected_answer_id !== null
                  ? 'border-jade bg-jade-soft'
                  : 'border-border bg-surface')
            }
          >
            <Txt
              variant="label"
              className={
                current === i ? 'text-primary' : q.selected_answer_id !== null ? 'text-jade' : 'text-muted'
              }
            >
              {i + 1}
            </Txt>
          </Pressable>
        ))}
      </View>
      <Card className="gap-4 py-8">
        <Txt variant="label" className="text-primary">
          {t('common.questionProgress', { number: current + 1, total: take.total_questions })}
        </Txt>
        <Txt variant="heading" accessibilityLiveRegion="polite">
          {question.content}
        </Txt>
        <Txt variant="small" className="text-muted">
          {t('take.chooseAnswer')}
        </Txt>
      </Card>
      <View accessibilityRole="radiogroup" accessibilityLabel={t('take.options')} className="gap-3">
        {question.answers.map((option, i) => {
          const selected = question.selected_answer_id === option.id;
          return (
            <Pressable
              key={option.id}
              accessibilityRole="radio"
              accessibilityLabel={`${String.fromCharCode(65 + i)}. ${option.content}`}
              accessibilityState={{ checked: selected, disabled: busy }}
              aria-checked={selected}
              disabled={busy}
              onPress={() => answer.mutate({ questionId: question.id, answerId: option.id })}
              className={
                'min-h-16 flex-row items-center gap-4 rounded-base border p-4 active:opacity-80 disabled:opacity-60 ' +
                (selected ? 'border-primary bg-primary-soft' : 'border-border bg-surface')
              }
            >
              <View
                className={
                  'h-9 w-9 items-center justify-center rounded-xl ' + (selected ? 'bg-primary' : 'bg-soft')
                }
              >
                <Txt variant="label" className={selected ? 'text-on-primary' : 'text-muted'}>
                  {selected ? '✓' : String.fromCharCode(65 + i)}
                </Txt>
              </View>
              <Txt className="flex-1">{option.content}</Txt>
            </Pressable>
          );
        })}
      </View>
      {answer.error ? (
        <Notice message={`${apiErrorMessage(answer.error, t)} ${t('take.saveRetry')}`} />
      ) : answer.isPending ? (
        <Txt variant="small" accessibilityLiveRegion="polite" className="text-muted">
          {t('take.saving')}
        </Txt>
      ) : question.selected_answer_id !== null ? (
        <Txt variant="small" accessibilityLiveRegion="polite" className="text-jade">
          {t('take.saved')}
        </Txt>
      ) : null}
      <View className="flex-row justify-between gap-3">
        <Button
          title={t('take.previous')}
          secondary
          disabled={current === 0 || busy}
          onPress={() => {
            setIndex((i) => i - 1);
            answer.reset();
          }}
        />
        <Button
          title={t('take.next')}
          secondary
          disabled={current === take.total_questions - 1 || busy}
          onPress={() => {
            setIndex((i) => i + 1);
            answer.reset();
          }}
        />
      </View>
      {finish.error ? <Notice message={apiErrorMessage(finish.error, t)} /> : null}
      <Button
        title={t('take.submit', { answered, total: take.total_questions })}
        disabled={answered !== take.total_questions || busy}
        loading={finish.isPending}
        onPress={() => setConfirmFinish(true)}
      />
      {confirmFinish ? (
        <Card>
          <Txt variant="heading">{t('take.submitTitle')}</Txt>
          <Txt className="text-muted">{t('take.submitHint')}</Txt>
          <Button
            title={t('take.confirmSubmit')}
            loading={finish.isPending}
            disabled={busy}
            onPress={() => {
              setConfirmFinish(false);
              finish.mutate();
            }}
          />
          <Button
            title={t('take.checkAgain')}
            secondary
            disabled={busy}
            onPress={() => setConfirmFinish(false)}
          />
        </Card>
      ) : null}
      {answered < take.total_questions ? (
        <Txt variant="small" className="text-center text-muted">
          {t('take.finishQuestions')}
        </Txt>
      ) : null}
    </Screen>
  );
}

function TakeResult({ take }: { take: TakeDetail }) {
  const { t } = useT();
  const [filter, setFilter] = useState<ReviewFilter>('all');
  const review = reviewQuestions(take.questions, filter);
  const accuracy = Math.round((take.correct_count / take.total_questions) * 100);
  return (
    <Screen>
      <Button title={t('common.library')} secondary onPress={() => router.replace('/exercises')} />
      <Card className="items-center bg-jade-soft">
        <Mascot happy size={130} />
        <Txt variant="label" className="text-jade">
          {t('take.complete')}
        </Txt>
        <Txt variant="title">{t('common.score', { score: take.score, max: take.max_score })}</Txt>
        <Txt className="text-center text-muted">
          {t('common.correctCount', { correct: take.correct_count, total: take.total_questions })} ·{' '}
          {t('take.accuracy', { percent: accuracy })}
        </Txt>
      </Card>
      <Txt variant="heading">{take.quiz.title}</Txt>
      <Txt className="text-muted">{t('take.reviewHint')}</Txt>
      <Button
        title={t('take.retryQuiz')}
        onPress={() => router.replace({ pathname: '/quiz/[id]', params: { id: String(take.quiz_id) } })}
      />
      <Txt variant="heading">{t('take.review')}</Txt>
      <View className="flex-row flex-wrap gap-2">
        {(
          [
            ['all', t('common.all')],
            ['incorrect', t('take.incorrect')],
            ['correct', t('take.correct')],
            ['unanswered', t('take.unanswered')],
          ] as const
        ).map(([value, label]) => (
          <Pressable
            key={value}
            accessibilityRole="button"
            accessibilityState={{ selected: filter === value }}
            aria-pressed={filter === value}
            onPress={() => setFilter(value)}
            className={
              'min-h-12 justify-center rounded-base border px-4 py-2 ' +
              (filter === value ? 'border-jade bg-jade-soft' : 'border-border bg-surface')
            }
          >
            <Txt variant="label" className={filter === value ? 'text-jade' : 'text-muted'}>
              {label} · {reviewQuestions(take.questions, value).length}
            </Txt>
          </Pressable>
        ))}
      </View>
      {!review.length ? (
        <Card>
          <Txt className="text-center text-muted">{t('take.emptyReview')}</Txt>
        </Card>
      ) : null}
      {review.map(({ question: q, number }) => {
        const outcome = questionOutcome(q);
        const correct = outcome === 'correct';
        return (
          <Card key={q.id} className="gap-3 p-5">
            <Txt variant="label" className={correct ? 'text-jade' : 'text-danger'}>
              {t('take.question', { number })} ·{' '}
              {t(correct ? 'take.correct' : outcome === 'unanswered' ? 'take.unanswered' : 'take.incorrect')}
            </Txt>
            <Txt className="font-body-bold">{q.content}</Txt>
            {q.answers.map((a) => (
              <View
                key={a.id}
                className={
                  'rounded-xl border p-3 ' +
                  (a.id === q.correct_answer_id
                    ? 'border-jade bg-jade-soft'
                    : a.id === q.selected_answer_id
                      ? 'border-danger bg-primary-soft'
                      : 'border-border bg-surface')
                }
              >
                <Txt>{a.content}</Txt>
                {a.id === q.correct_answer_id || a.id === q.selected_answer_id ? (
                  <Txt variant="label" className={a.id === q.correct_answer_id ? 'text-jade' : 'text-danger'}>
                    {a.id === q.correct_answer_id ? t('take.correctAnswer') : ''}
                    {a.id === q.selected_answer_id ? ` · ${t('take.yourAnswer')}` : ''}
                  </Txt>
                ) : null}
              </View>
            ))}
          </Card>
        );
      })}
      <Button title={t('take.viewHistory')} secondary onPress={() => router.replace('/history')} />
    </Screen>
  );
}
