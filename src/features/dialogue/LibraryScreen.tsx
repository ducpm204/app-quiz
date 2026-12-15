import { usePreferences } from '@/store/preferences';
import { useRef, useState } from 'react';
import { ActivityIndicator, Pressable, RefreshControl, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { Button, Txt } from '@/components/ui';
import { useT } from '@/store/settings';
import { useTheme } from '@/theme';
import { type DialogueSummary } from '@/services/api';
import { Icon } from './Icon';
import { useDialogue, useDialogues, useDialogueProgress } from './hooks';
import { useTopics } from '@/features/quiz/hooks';
import { StudyBackground } from '@/theme/StudyBackground';
import { LessonMap, ResumeLesson } from './LessonMap';
import { latestUnfinishedLesson } from './practice';

export default function LibraryScreen() {
  const { preferences } = usePreferences();
  return <LibraryContent key={preferences.level} />;
}

function LibraryContent() {
  const { t } = useT();
  const { colors } = useTheme();
  const { preferences } = usePreferences();
  const scroll = useRef<ScrollView>(null);
  const [level, setLevel] = useState<number | undefined>(preferences.level);
  const [page, setPage] = useState(1);
  const [topic, setTopic] = useState<number | null>(null);
  const query = useDialogues(level, page, topic ?? undefined);
  const topicQuery = useTopics();
  const { progress, storageError } = useDialogueProgress();
  const lessons = query.data?.data ?? [];
  const topics = topicQuery.data ?? [];
  const lastSlug = latestUnfinishedLesson(progress);
  const lastQuery = useDialogue(lastSlug ?? '', !!lastSlug);
  const featured = lastQuery.data ?? lessons.find((lesson) => !progress[lesson.slug]?.completed);
  const open = (lesson: DialogueSummary) =>
    router.push({ pathname: '/dialogue/[slug]', params: { slug: lesson.slug } });
  const changePage = (next: number) => {
    setPage(next);
    scroll.current?.scrollTo({ y: 0, animated: false });
  };
  return (
    <SafeAreaView edges={['top', 'left', 'right']} className="flex-1 bg-bg">
      <StudyBackground />
      <ScrollView
        ref={scroll}
        contentContainerStyle={{ padding: 20, paddingBottom: 28 }}
        refreshControl={
          <RefreshControl
            refreshing={query.isRefetching}
            onRefresh={() => {
              void query.refetch();
              if (lastSlug) void lastQuery.refetch();
            }}
            tintColor={colors.primary}
          />
        }
      >
        <View className="w-full max-w-[680px] gap-5 self-center">
          <View className="items-center gap-1 border-b border-border pb-4">
            <View className="mb-1 h-10 w-10 items-center justify-center rounded-full bg-primary-soft">
              <Icon name="book" color={colors.primary} size={21} />
            </View>
            <Txt variant="title" className="text-center text-[28px] leading-9">
              {t('dialogue.mapTitle')}
            </Txt>
            <Txt variant="small" className="text-center text-muted">
              {t('dialogue.intro')}
            </Txt>
          </View>
          {featured && (
            <ResumeLesson
              lesson={featured}
              progress={progress[featured.slug]}
              onOpen={() => open(featured)}
            />
          )}
          <View className="flex-row gap-2" accessibilityRole="tablist">
            {[undefined, 1, 2, 3].map((value) => (
              <Pressable
                key={value ?? 'all'}
                accessibilityRole="tab"
                accessibilityState={{ selected: value === level }}
                aria-selected={value === level}
                onPress={() => {
                  setLevel(value);
                  setPage(1);
                  setTopic(null);
                }}
                className={`min-h-12 min-w-0 flex-1 items-center justify-center rounded-base border px-2 ${value === level ? 'border-primary bg-primary' : 'border-border bg-surface'}`}
              >
                <Txt className={`font-body-bold ${value === level ? 'text-on-primary' : 'text-muted'}`}>
                  {value ? `HSK ${value}` : t('dialogue.all')}
                </Txt>
              </Pressable>
            ))}
          </View>
          {topics.length > 1 && (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
              {[{ id: null, name: t('dialogue.all') }, ...topics].map(({ id, name }) => (
                <Pressable
                  key={id ?? 'all'}
                  accessibilityRole="button"
                  accessibilityState={{ selected: topic === id }}
                  aria-pressed={topic === id}
                  onPress={() => {
                    setTopic(id);
                    setPage(1);
                  }}
                  className={`min-h-12 justify-center rounded-lg px-3 ${topic === id ? 'bg-primary-soft' : 'bg-soft'}`}
                >
                  <Txt
                    variant="small"
                    className={topic === id ? 'font-body-bold text-primary' : 'text-muted'}
                  >
                    {name}
                  </Txt>
                </Pressable>
              ))}
            </ScrollView>
          )}
          <View className="gap-1">
            <Txt variant="heading">{t('dialogue.tab')}</Txt>
            {query.isPending ? (
              <View className="items-center gap-3 py-12">
                <ActivityIndicator color={colors.primary} />
                <Txt className="text-muted">{t('dialogue.loading')}</Txt>
              </View>
            ) : query.isError ? (
              <View className="gap-4 py-6">
                <Txt className="text-danger" accessibilityRole="alert">
                  {t('dialogue.error')}
                </Txt>
                <Button
                  secondary
                  title={t('dialogue.retry')}
                  onPress={() => {
                    void query.refetch();
                  }}
                />
              </View>
            ) : !query.data?.data.length ? (
              <Txt className="py-10 text-muted">{t('dialogue.empty')}</Txt>
            ) : (
              <LessonMap
                lessons={lessons}
                progress={progress}
                featuredSlug={featured?.slug}
                page={query.data.page}
                lastPage={query.data.lastPage}
                onOpen={open}
              />
            )}
          </View>
          {query.data && query.data.lastPage > 1 && (
            <View className="flex-row flex-wrap justify-between gap-2">
              <Button
                secondary
                title={t('common.previous')}
                disabled={page <= 1}
                onPress={() => changePage(page - 1)}
              />
              <Button
                secondary
                title={t('common.next')}
                disabled={page >= query.data.lastPage}
                onPress={() => changePage(page + 1)}
              />
            </View>
          )}
          {storageError && (
            <Txt variant="small" className="text-danger">
              {t('dialogue.storageError')}
            </Txt>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
