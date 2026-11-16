import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { Brand, Button, Card, Field, Mascot, Screen, Txt } from '@/components/ui';
import type { HskLevel, HskVersion } from '@/services/api';
import { useSession } from '@/store/session';
import { useCompanion } from '@/store/companion';
import { COMPANION_NAMES } from '@/services/companion';
import { LevelFilter, LoadingQuiz, QuizCard, QuizError } from '@/features/quiz/components';
import TopicPicker from '@/features/quiz/TopicPicker';
import { useQuizzes } from '@/features/quiz/hooks';

export default function HomeScreen() {
  const { user } = useSession();
  const { companion } = useCompanion();
  const [search, setSearch] = useState('');
  const [q, setQuery] = useState('');
  const [level, setLevel] = useState<HskLevel | undefined>('HSK0');
  const [version, setVersion] = useState<HskVersion>('2026');
  const [source, setSource] = useState<'all' | 'common' | 'mine'>('all');
  const mine = source === 'mine';
  const common = source === 'common';
  const [topicId, setTopicId] = useState<number>();
  const [page, setPage] = useState(1);
  const result = useQuizzes({ q, level, hsk_version: version, mine, common, topic_id: topicId, page });
  function searchNow() {
    setQuery(search.trim());
    setPage(1);
  }
  return (
    <Screen>
      <Brand />
      <View className="gap-2">
        <Txt variant="label" className="text-jade">
          Xin chào, {user?.first_name || user?.user_name}
        </Txt>
        <Txt variant="title">Học tiếng Trung.{'\n'}Vững từng cấp độ.</Txt>
        <Txt className="text-muted">
          Luyện chữ Hán và pinyin. Chọn bộ HSK và cấp độ phù hợp, làm bài rồi xem lại đáp án.
        </Txt>
      </View>
      <Card className="gap-3 bg-primary-soft p-5">
        <View className="flex-row items-center gap-2">
          <View className="flex-1 gap-2">
            <Txt variant="heading" className="text-primary">
              {COMPANION_NAMES[companion ?? 'ming']} học cùng bạn
            </Txt>
            <Txt variant="small" className="text-muted">
              Soạn câu hỏi bằng tiếng Trung, thêm hướng dẫn tiếng Việt để cùng nhau luyện tập.
            </Txt>
          </View>
          <Mascot happy size={100} />
        </View>
        <Button title="＋ Tạo bài luyện tập" onPress={() => router.push('/quiz/create')} />
      </Card>
      <View className="gap-3">
        <TopicPicker
          value={topicId}
          onChange={(value) => {
            setTopicId(value);
            setPage(1);
          }}
        />
        <Field
          label="Tìm bài luyện tiếng Trung"
          placeholder="Nhập tên bài luyện tập…"
          value={search}
          onChangeText={setSearch}
          maxLength={100}
          returnKeyType="search"
          onSubmitEditing={searchNow}
        />
        <Button title="Tìm kiếm" secondary onPress={searchNow} />
        <View className="flex-row gap-2">
          {(['2.0', '2026'] as const).map((value) => (
            <Pressable
              key={value}
              accessibilityRole="button"
              accessibilityState={{ selected: version === value }}
              aria-pressed={version === value}
              onPress={() => {
                setVersion(value);
                setLevel(undefined);
                setPage(1);
              }}
              className={
                'min-h-12 flex-1 items-center justify-center rounded-base border px-2 py-3 ' +
                (version === value ? 'border-primary bg-primary-soft' : 'border-border bg-surface')
              }
            >
              <Txt variant="label" className={version === value ? 'text-primary' : 'text-muted'}>
                {value === '2.0' ? 'HSK 2.0' : 'HSK mới · 2026'}
              </Txt>
            </Pressable>
          ))}
        </View>
        <LevelFilter
          value={level}
          version={version}
          onChange={(value) => {
            setLevel(value);
            setPage(1);
          }}
        />
        <Txt variant="small" className="text-muted">
          {version === '2.0'
            ? 'HSK 2.0 có 6 cấp độ. Số từ lũy kế: 150 · 300 · 600 · 1.200 · 2.500 · 5.000. Mỗi cấp bao gồm từ của các cấp trước.'
            : 'Bắt đầu với cấp 0 nhập môn, rồi luyện HSK1–6. Cấp 0 là bộ từ cơ bản riêng của app, không phải cấp HSK chính thức. Bài luyện tập trung vào chữ Hán và pinyin.'}
        </Txt>
      </View>
      <View className="flex-row gap-2">
        {(['all', 'common', 'mine'] as const).map((value) => (
          <Pressable
            key={value}
            accessibilityRole="button"
            accessibilityState={{ selected: source === value }}
            aria-pressed={source === value}
            onPress={() => {
              setSource(value);
              if (value === 'mine') {
                setVersion('2.0');
                setLevel(undefined);
              }
              setPage(1);
            }}
            className={
              'min-h-12 flex-1 items-center justify-center rounded-base border ' +
              (value === source ? 'border-jade bg-jade-soft' : 'border-border bg-surface')
            }
          >
            <Txt variant="label" className={value === source ? 'text-jade' : 'text-muted'}>
              {value === 'mine' ? 'Bài của tôi' : value === 'common' ? 'Quiz mặc định' : 'Khám phá'}
            </Txt>
          </Pressable>
        ))}
      </View>
      <View className="flex-row items-center justify-between gap-3">
        <View className="flex-1">
          <Txt variant="heading">
            {mine
              ? 'Góc sáng tạo của bạn'
              : q || level || topicId
                ? 'Kết quả tìm kiếm'
                : common
                  ? 'Quiz mặc định'
                  : 'Mới được chia sẻ'}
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
          <Txt variant="heading">{mine ? 'Tạo bài luyện đầu tiên' : 'Chưa tìm thấy bài luyện'}</Txt>
          <Txt className="text-center text-muted">
            {mine
              ? 'Tạo câu hỏi, chọn đáp án đúng và chia sẻ bài luyện tập của bạn.'
              : 'Thử tên khác, đổi cấp độ hoặc tạo một bài luyện mới.'}
          </Txt>
          <Button title="Tạo bài luyện mới" onPress={() => router.push('/quiz/create')} />
        </Card>
      )}
    </Screen>
  );
}
