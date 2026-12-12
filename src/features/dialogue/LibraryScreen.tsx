import { useState } from 'react';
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
import { DialogueCover } from './DialogueCover';

export default function LibraryScreen() {
  const { t } = useT();
  const { colors } = useTheme();
  const [level, setLevel] = useState<number>();
  const [page, setPage] = useState(1);
  const [topic, setTopic] = useState<number | null>(null);
  const query = useDialogues(level, page, topic ?? undefined);
  const topicQuery = useTopics();
  const { progress, storageError } = useDialogueProgress();
  const lessons = query.data?.data ?? [];
  const topics = topicQuery.data ?? [];
  const lastSlug = Object.entries(progress)
    .filter(([, p]) => !p.completed)
    .sort((a, b) => b[1].updatedAt - a[1].updatedAt)[0]?.[0];
  const lastQuery = useDialogue(lastSlug ?? '', !!lastSlug);
  const last = lastQuery.data;
  const open = (lesson: DialogueSummary) =>
    router.push({ pathname: '/dialogue/[slug]', params: { slug: lesson.slug } });
  return (
    <SafeAreaView edges={['top', 'left', 'right']} className="flex-1 bg-bg">
      <StudyBackground />
      <ScrollView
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
          <View className="flex-row items-center gap-3">
            <View className="flex-1 gap-1">
              <Txt variant="title">{t('dialogue.title')}</Txt>
              <Txt className="text-muted">{t('dialogue.intro')}</Txt>
            </View>
          </View>
          {last && (
            <Pressable
              onPress={() => open(last)}
              accessibilityRole="button"
              accessibilityLabel={`${t('dialogue.continue')}: ${last.title}`}
              className="gap-3 rounded-lg border border-border bg-surface p-4 active:opacity-80"
            >
              <View className="flex-row items-center gap-2">
                <Icon name="headphones" color={colors.jade} size={20} />
                <Txt className="font-body-bold text-jade">{t('dialogue.continue')}</Txt>
              </View>
              <View className="flex-row items-center gap-3">
                <DialogueCover uri={last.thumbnail_url ?? last.image_url} title={last.title} thumbnail />
                <Txt className="flex-1 font-body-bold text-[17px]">{last.title}</Txt>
              </View>
              <View className="flex-row items-center justify-between gap-2">
                <Txt variant="small" className="text-muted">
                  HSK {last.hsk_level} ·{' '}
                  {t('dialogue.line', {
                    current: Math.min((progress[last.slug]?.index ?? 0) + 1, last.lines_count),
                    total: last.lines_count,
                  })}
                </Txt>
                <View className="flex-row items-center gap-1">
                  <Txt className="font-body-bold text-jade">{t('dialogue.resume')}</Txt>
                  <Icon name="chevron" color={colors.jade} size={18} />
                </View>
              </View>
            </Pressable>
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
            <Txt variant="heading">{t('dialogue.lessons')}</Txt>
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
            ) : !lessons.length ? (
              <Txt className="py-10 text-muted">{t('dialogue.empty')}</Txt>
            ) : (
              lessons.map((lesson) => {
                const done = progress[lesson.slug]?.completed;
                return (
                  <Pressable
                    key={lesson.id}
                    onPress={() => open(lesson)}
                    accessibilityRole="button"
                    accessibilityLabel={`${lesson.title}, HSK ${lesson.hsk_level}, ${t('dialogue.lines', { count: lesson.lines_count })}${done ? `, ${t('dialogue.completed')}` : ''}`}
                    className="flex-row items-center gap-3 border-b border-border py-4 active:opacity-70"
                  >
                    <DialogueCover
                      uri={lesson.thumbnail_url ?? lesson.image_url}
                      title={lesson.title}
                      thumbnail
                    />
                    <View className="flex-1 gap-1.5">
                      <Txt variant="small" className="font-body-bold text-primary">
                        HSK {lesson.hsk_level}
                        {lesson.topic ? ` · ${lesson.topic.name}` : ''}
                      </Txt>
                      <Txt className="font-body-bold text-[17px] leading-6">{lesson.title}</Txt>
                      <Txt variant="small" className="text-muted">
                        {t('dialogue.lines', { count: lesson.lines_count })} ·{' '}
                        {done
                          ? t('dialogue.completed')
                          : lesson.ready_lines_count === 0
                            ? t('dialogue.noAudio')
                            : lesson.ready_lines_count === lesson.lines_count
                              ? t('dialogue.audioReady')
                              : t('dialogue.partialAudio', { count: lesson.ready_lines_count })}
                      </Txt>
                    </View>
                    <Icon name="chevron" color={colors.muted} size={18} />
                  </Pressable>
                );
              })
            )}
          </View>
          {query.data && query.data.lastPage > 1 && (
            <View className="gap-3">
              <Txt variant="small" className="text-muted">
                {t('dialogue.page', { current: page, total: query.data.lastPage })}
              </Txt>
              <View className="flex-row justify-between">
                <Pressable
                  accessibilityRole="button"
                  disabled={page === 1}
                  onPress={() => {
                    setPage((p) => p - 1);
                    setTopic(null);
                  }}
                  className="min-h-12 justify-center px-4 disabled:opacity-40"
                >
                  <Txt>{t('dialogue.previous')}</Txt>
                </Pressable>
                <Pressable
                  accessibilityRole="button"
                  disabled={page === query.data.lastPage}
                  onPress={() => {
                    setPage((p) => p + 1);
                    setTopic(null);
                  }}
                  className="min-h-12 justify-center px-4 disabled:opacity-40"
                >
                  <Txt>{t('dialogue.next')}</Txt>
                </Pressable>
              </View>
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
