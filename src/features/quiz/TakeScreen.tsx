import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { Button, Card, Mascot, Notice, Screen, Txt } from '@/components/ui';
import { quizApi, type TakeDetail } from '@/services/api';
import { LoadingQuiz, QuizError } from './components';
import { questionOutcome, reviewQuestions, type ReviewFilter } from './review';

export default function TakeScreen({ id }: { id: number }) {
  const client = useQueryClient();
  const key = ['take', id];
  const result = useQuery({ queryKey: key, queryFn: () => quizApi.take(id) });
  const [index, setIndex] = useState(0);
  const answer = useMutation({
    mutationFn: ({ questionId, answerId }: { questionId: number; answerId: number }) =>
      quizApi.answer(id, questionId, answerId),
    onMutate: () => client.cancelQueries({ queryKey: ['take', id] }),
    onSuccess: (_data, input) => {
      client.setQueryData<TakeDetail>(['take', id], (old) => {
        if (!old) return old;
        const questions = old.questions.map((q) =>
          q.id === input.questionId ? { ...q, selected_answer_id: input.answerId } : q,
        );
        return {
          ...old,
          questions,
          answered_count: questions.filter((q) => q.selected_answer_id !== null).length,
        };
      });
      void client.invalidateQueries({ queryKey: ['takes'] });
    },
  });
  const finish = useMutation({
    mutationFn: () => quizApi.finish(id),
    onMutate: () => client.cancelQueries({ queryKey: ['take', id] }),
    onSuccess: (take) => {
      client.setQueryData(['take', id], take);
      void client.invalidateQueries({ queryKey: ['takes'] });
    },
  });
  const take = result.data;
  const busy = answer.isPending || finish.isPending;
  if (result.isPending)
    return (
      <Screen>
        <LoadingQuiz />
      </Screen>
    );
  if (result.isError)
    return (
      <Screen>
        <Button title="← Về thư viện" secondary onPress={() => router.replace('/home')} />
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
        title="← Lưu lại và về thư viện"
        secondary
        disabled={busy}
        onPress={() => router.replace('/home')}
      />
      <View className="gap-2">
        <Txt variant="label" className="text-jade">
          TỰ LUYỆN · KHÔNG GIỚI HẠN THỜI GIAN
        </Txt>
        <Txt variant="heading">{take.quiz.title}</Txt>
        <Txt variant="small" className="text-muted">
          Đã lưu {answered}/{take.total_questions} câu · Tiếp tục bất cứ lúc nào trong Lịch sử.
        </Txt>
      </View>
      <View
        accessibilityRole="progressbar"
        accessibilityValue={{ min: 0, max: take.total_questions, now: answered }}
        aria-valuemin={0}
        aria-valuemax={take.total_questions}
        aria-valuenow={answered}
        accessibilityLabel="Số câu đã trả lời"
        className="h-2 overflow-hidden rounded-pill bg-border"
      >
        <View className="h-full bg-jade" style={{ width: `${(answered / take.total_questions) * 100}%` }} />
      </View>
      <View className="flex-row flex-wrap gap-2">
        {take.questions.map((q, i) => (
          <Pressable
            key={q.id}
            accessibilityRole="button"
            accessibilityLabel={`Câu ${i + 1}${q.selected_answer_id !== null ? ', đã trả lời' : ''}`}
            accessibilityState={{ selected: current === i, disabled: busy }}
            aria-pressed={current === i}
            disabled={busy}
            onPress={() => {
              setIndex(i);
              answer.reset();
            }}
            className={
              'h-11 min-w-11 items-center justify-center rounded-xl border px-2 ' +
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
          CÂU {current + 1} / {take.total_questions}
        </Txt>
        <Txt variant="heading" accessibilityLiveRegion="polite">
          {question.content}
        </Txt>
        <Txt variant="small" className="text-muted">
          Chọn một đáp án.
        </Txt>
      </Card>
      <View accessibilityRole="radiogroup" accessibilityLabel="Các đáp án" className="gap-3">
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
        <Notice message={`${answer.error.message} Lựa chọn chưa được xác nhận; hãy chọn lại để thử lưu.`} />
      ) : answer.isPending ? (
        <Txt variant="small" accessibilityLiveRegion="polite" className="text-muted">
          Đang lưu đáp án…
        </Txt>
      ) : question.selected_answer_id !== null ? (
        <Txt variant="small" accessibilityLiveRegion="polite" className="text-jade">
          ✓ Đáp án đã được lưu
        </Txt>
      ) : null}
      <View className="flex-row justify-between gap-3">
        <Button
          title="← Câu trước"
          secondary
          disabled={current === 0 || busy}
          onPress={() => {
            setIndex((i) => i - 1);
            answer.reset();
          }}
        />
        <Button
          title="Câu sau →"
          secondary
          disabled={current === take.total_questions - 1 || busy}
          onPress={() => {
            setIndex((i) => i + 1);
            answer.reset();
          }}
        />
      </View>
      {finish.error ? <Notice message={finish.error.message} /> : null}
      <Button
        title={`Nộp bài · ${answered}/${take.total_questions} câu`}
        disabled={answered !== take.total_questions || answer.isPending}
        loading={finish.isPending}
        onPress={() => finish.mutate()}
      />
      {answered < take.total_questions ? (
        <Txt variant="small" className="text-center text-muted">
          Hoàn thành các câu còn lại để xem điểm và đáp án đúng.
        </Txt>
      ) : null}
    </Screen>
  );
}

function TakeResult({ take }: { take: TakeDetail }) {
  const [filter, setFilter] = useState<ReviewFilter>('all');
  const review = reviewQuestions(take.questions, filter);
  const accuracy = Math.round((take.correct_count / take.total_questions) * 100);
  return (
    <Screen>
      <Button title="← Về thư viện" secondary onPress={() => router.replace('/home')} />
      <Card className="items-center bg-jade-soft">
        <Mascot happy size={130} />
        <Txt variant="label" className="text-jade">
          HOÀN THÀNH RỒI · 做得好!
        </Txt>
        <Txt variant="title">
          {take.score}/{take.max_score} điểm
        </Txt>
        <Txt className="text-center text-muted">
          {take.correct_count}/{take.total_questions} câu đúng · Chính xác {accuracy}%
        </Txt>
      </Card>
      <Txt variant="heading">{take.quiz.title}</Txt>
      <Txt className="text-muted">
        Xem lại từng câu. Những lựa chọn hôm nay là nền tảng cho lần tiến bộ tiếp theo.
      </Txt>
      <Button
        title="Luyện lại bài này"
        onPress={() => router.replace({ pathname: '/quiz/[id]', params: { id: String(take.quiz_id) } })}
      />
      <Txt variant="heading">Cùng xem lại nhé</Txt>
      <View className="flex-row flex-wrap gap-2">
        {(
          [
            ['all', 'Tất cả'],
            ['incorrect', 'Cần ôn lại'],
            ['correct', 'Đã đúng'],
            ['unanswered', 'Chưa trả lời'],
          ] as const
        ).map(([value, label]) => (
          <Pressable
            key={value}
            accessibilityRole="button"
            accessibilityState={{ selected: filter === value }}
            aria-pressed={filter === value}
            onPress={() => setFilter(value)}
            className={
              'min-h-11 justify-center rounded-pill border px-4 py-2 ' +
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
          <Txt className="text-center text-muted">Không có câu hỏi trong mục này.</Txt>
        </Card>
      ) : null}
      {review.map(({ question: q, number }) => {
        const outcome = questionOutcome(q);
        const correct = outcome === 'correct';
        return (
          <Card key={q.id} className="gap-3 p-5">
            <Txt variant="label" className={correct ? 'text-jade' : 'text-danger'}>
              CÂU {number} ·{' '}
              {correct ? 'CHÍNH XÁC' : outcome === 'unanswered' ? 'CHƯA TRẢ LỜI' : 'CẦN ÔN LẠI'}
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
                    {a.id === q.correct_answer_id ? '✓ Đáp án đúng' : ''}
                    {a.id === q.selected_answer_id ? ' · Bạn đã chọn' : ''}
                  </Txt>
                ) : null}
              </View>
            ))}
          </Card>
        );
      })}
      <Button title="Xem lịch sử luyện tập" secondary onPress={() => router.replace('/history')} />
    </Screen>
  );
}
