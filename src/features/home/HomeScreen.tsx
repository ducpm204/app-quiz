import { useQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { Brand, Button, Card, Field, Mascot, Screen, Txt } from '@/components/ui';
import { quizApi, type HskLevel } from '@/services/api';
import { useSession } from '@/store/session';
import { LevelFilter, LoadingQuiz, QuizCard, QuizError } from '@/features/quiz/components';

export default function HomeScreen() {
  const { user } = useSession();
  const [search, setSearch] = useState('');
  const [q, setQuery] = useState('');
  const [level, setLevel] = useState<HskLevel>();
  const [mine, setMine] = useState(false);
  const [page, setPage] = useState(1);
  const result = useQuery({
    queryKey: ['quizzes', { q, level, mine, page }],
    queryFn: () => quizApi.list({ q, level, mine, page }),
  });
  function searchNow() {
    setQuery(search.trim());
    setPage(1);
  }
  return (
    <Screen>
      <Brand />
      <View className="gap-2">
        <Txt variant="label" className="text-jade">
          你好, {user?.first_name || user?.user_name} · HỌC QUA TỪNG CÂU HỎI
        </Txt>
        <Txt variant="title">Một chút tò mò.{'\n'}Thêm nhiều hiểu biết.</Txt>
        <Txt className="text-muted">
          Khám phá quiz tiếng Trung, thử sức và tạo bài luyện tập theo cách của bạn.
        </Txt>
      </View>
      <Card className="gap-3 bg-primary-soft p-5">
        <View className="flex-row items-center gap-2">
          <View className="flex-1 gap-2">
            <Txt variant="heading" className="text-primary">
              Biến kiến thức thành quiz
            </Txt>
            <Txt variant="small" className="text-muted">
              Từ vựng, ngữ pháp hay văn hóa — bắt đầu với điều bạn yêu thích.
            </Txt>
          </View>
          <Mascot happy size={100} />
        </View>
        <Button title="＋ Tạo quiz của bạn" onPress={() => router.push('/quiz/create')} />
      </Card>
      <View className="gap-3">
        <Field
          label="Tìm quiz"
          placeholder="Nhập tên bài luyện tập…"
          value={search}
          onChangeText={setSearch}
          maxLength={100}
          returnKeyType="search"
          onSubmitEditing={searchNow}
        />
        <Button title="Tìm kiếm" secondary onPress={searchNow} />
        <LevelFilter
          value={level}
          onChange={(value) => {
            setLevel(value);
            setPage(1);
          }}
        />
      </View>
      <View className="flex-row gap-2">
        {[false, true].map((own) => (
          <Pressable
            key={String(own)}
            accessibilityRole="button"
            accessibilityState={{ selected: mine === own }}
            aria-pressed={mine === own}
            onPress={() => {
              setMine(own);
              setPage(1);
            }}
            className={
              'min-h-12 flex-1 items-center justify-center rounded-base border ' +
              (own === mine ? 'border-jade bg-jade-soft' : 'border-border bg-surface')
            }
          >
            <Txt variant="label" className={own === mine ? 'text-jade' : 'text-muted'}>
              {own ? 'Quiz của tôi' : 'Khám phá'}
            </Txt>
          </Pressable>
        ))}
      </View>
      <View className="flex-row items-center justify-between gap-3">
        <View className="flex-1">
          <Txt variant="heading">
            {mine ? 'Góc sáng tạo của bạn' : q || level ? 'Kết quả tìm kiếm' : 'Mới được chia sẻ'}
          </Txt>
          {result.data ? (
            <Txt variant="small" className="text-muted">
              {result.data.meta.total} bài luyện tập
            </Txt>
          ) : null}
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Làm mới thư viện"
          onPress={() => {
            void result.refetch();
          }}
          className="min-h-11 justify-center px-3"
        >
          <Txt variant="label" className="text-primary">
            Làm mới
          </Txt>
        </Pressable>
      </View>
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
        <View className="gap-4">
          {result.data.data.map((quiz) => (
            <QuizCard key={quiz.id} quiz={quiz} />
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
        </View>
      ) : (
        <Card className="items-center">
          <Txt className="text-4xl leading-[48px] text-jade">知</Txt>
          <Txt variant="heading">{mine ? 'Quiz đầu tiên đang chờ bạn' : 'Chưa tìm thấy quiz'}</Txt>
          <Txt className="text-center text-muted">
            {mine
              ? 'Tạo câu hỏi, chọn đáp án đúng và chia sẻ bài luyện tập của bạn.'
              : 'Thử tên khác, đổi cấp độ hoặc tạo một quiz mới.'}
          </Txt>
          <Button title="Tạo quiz mới" onPress={() => router.push('/quiz/create')} />
        </Card>
      )}
    </Screen>
  );
}
