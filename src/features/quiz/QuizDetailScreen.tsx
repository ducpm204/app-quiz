import { router } from 'expo-router';
import { View } from 'react-native';
import { Button, Card, Notice, Screen, Txt } from '@/components/ui';
import { useQuiz, useStartTake } from './hooks';
import { LoadingQuiz, QuizError } from './components';

export default function QuizDetailScreen({ id }: { id: number }) {
  const result = useQuiz(id);
  const start = useStartTake(id);
  const quiz = result.data;
  return (
    <Screen>
      <Button title="← Về thư viện" secondary onPress={() => router.replace('/home')} />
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
              {quiz.level ?? 'KHÔNG PHÂN CẤP'} · {quiz.hsk_version === '2026' ? 'HSK 2026' : 'HSK 2.0'} ·
              TIẾNG TRUNG
            </Txt>
          </Card>
          <View className="gap-3">
            <Txt variant="title">{quiz.title}</Txt>
            {quiz.topic ? (
              <Txt variant="label" className="text-primary">
                Chủ đề: {quiz.topic.name}
              </Txt>
            ) : null}
            <Txt variant="small" className="text-muted">
              {quiz.host ? `Được tạo bởi ${quiz.host.user_name}` : 'Quiz mặc định'}
            </Txt>
            {quiz.summary ? <Txt>{quiz.summary}</Txt> : null}
          </View>
          <View className="flex-row gap-3">
            <Card className="flex-1 items-center p-4">
              <Txt variant="heading">{quiz.questions_count}</Txt>
              <Txt variant="small" className="text-muted">
                câu hỏi
              </Txt>
            </Card>
            <Card className="flex-1 items-center p-4">
              <Txt variant="heading">{quiz.score}</Txt>
              <Txt variant="small" className="text-muted">
                điểm tối đa
              </Txt>
            </Card>
          </View>
          <Txt className="text-muted">
            Tự luyện theo nhịp của bạn. Mỗi lựa chọn được lưu trên tài khoản; đáp án đúng sẽ xuất hiện sau khi
            nộp bài.
          </Txt>
          {start.error ? <Notice message={start.error.message} /> : null}
          <Button
            title="Bắt đầu luyện tập →"
            loading={start.isPending}
            onPress={() =>
              start.mutate(undefined, {
                onSuccess: (takeId) =>
                  router.replace({ pathname: '/take/[id]', params: { id: String(takeId) } }),
              })
            }
          />
          <Txt variant="heading">Có gì trong bài này?</Txt>
          {quiz.questions.map((question, index) => (
            <Card key={question.id} className="gap-2 p-4">
              <Txt variant="label" className="text-jade">
                CÂU {index + 1} · {question.answers.length} LỰA CHỌN
              </Txt>
              <Txt>{question.content}</Txt>
            </Card>
          ))}
        </>
      ) : null}
    </Screen>
  );
}
