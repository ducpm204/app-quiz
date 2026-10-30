import { useQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { Brand, Button, Card, Screen, Txt } from '@/components/ui';
import { quizApi } from '@/services/api';
import { LoadingQuiz, QuizError } from './components';

export default function HistoryScreen() {
  const [page, setPage] = useState(1);
  const result = useQuery({ queryKey: ['takes', page], queryFn: () => quizApi.history(page) });
  return (
    <Screen>
      <Brand />
      <View className="gap-2">
        <Txt variant="label" className="text-jade">
          MỖI LẦN THỬ, MỘT BƯỚC TIẾN
        </Txt>
        <Txt variant="title">Hành trình của bạn</Txt>
        <Txt className="text-muted">Tiếp tục bài đang làm hoặc xem lại những điều đã học.</Txt>
      </View>
      <Button
        title="Làm mới lịch sử"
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
              accessibilityLabel={`${take.finished_at ? 'Xem kết quả' : 'Tiếp tục'} ${take.quiz.title}`}
              onPress={() => router.push({ pathname: '/take/[id]', params: { id: String(take.id) } })}
            >
              <Card>
                <Txt variant="label" className={take.finished_at ? 'text-jade' : 'text-gold'}>
                  {take.finished_at ? 'ĐÃ HOÀN THÀNH' : 'ĐANG LUYỆN TẬP'}
                </Txt>
                <Txt variant="heading">{take.quiz.title}</Txt>
                <View className="flex-row items-center justify-between gap-3">
                  <Txt variant="small" className="text-muted">
                    {take.finished_at
                      ? `${take.correct_count}/${take.total_questions} câu đúng · ${take.score}/${take.max_score} điểm`
                      : `${take.answered_count}/${take.total_questions} câu đã lưu`}
                  </Txt>
                  <Txt variant="label" className="text-primary">
                    {take.finished_at ? 'Xem lại →' : 'Tiếp tục →'}
                  </Txt>
                </View>
              </Card>
            </Pressable>
          ))}
          <View className="flex-row items-center justify-between gap-3">
            <Button title="← Trước" secondary disabled={page <= 1} onPress={() => setPage((p) => p - 1)} />
            <Txt variant="small">
              {page}/{result.data.meta.last_page}
            </Txt>
            <Button
              title="Sau →"
              secondary
              disabled={page >= result.data.meta.last_page}
              onPress={() => setPage((p) => p + 1)}
            />
          </View>
        </>
      ) : (
        <Card>
          <Txt variant="heading">Chưa có lượt luyện tập</Txt>
          <Txt className="text-muted">Chọn một bài luyện tiếng Trung trong thư viện để bắt đầu.</Txt>
          <Button title="Khám phá bài luyện" onPress={() => router.navigate('/home')} />
        </Card>
      )}
    </Screen>
  );
}
