import { Pressable, View } from 'react-native';
import { Txt } from '@/components/ui';
import type { DialogueSummary } from '@/services/api';
import { useT } from '@/store/settings';
import { useTheme } from '@/theme';
import { DialogueCover } from './DialogueCover';
import { Icon } from './Icon';
import { clampLine, type DialogueProgress, type LessonProgress } from './practice';

export function ResumeLesson({
  lesson,
  progress,
  onOpen,
}: {
  lesson: DialogueSummary;
  progress?: LessonProgress;
  onOpen: () => void;
}) {
  const { t } = useT();
  const { colors } = useTheme();
  const cover = lesson.image_url ?? lesson.thumbnail_url;
  const resume = progress && !progress.completed;
  const action = t(resume ? 'dialogue.resume' : 'dialogue.openLesson');
  const position =
    resume && lesson.lines_count
      ? t('dialogue.line', {
          current: clampLine(progress.index, lesson.lines_count) + 1,
          total: lesson.lines_count,
        })
      : t('dialogue.lines', { count: lesson.lines_count });

  return (
    <View className="pb-1 pr-1">
      <View pointerEvents="none" className="absolute bottom-0 left-1 right-0 top-1 rounded-lg bg-border" />
      <View className="overflow-hidden rounded-lg border-2 border-ink bg-surface">
        <View className="min-h-[136px] flex-row items-center gap-3 bg-jade-soft p-4">
          <View className="min-w-0 flex-1 gap-2">
            <View className="self-start rounded-full bg-primary px-2.5 py-1">
              <Txt variant="label" className="text-on-primary">
                HSK {lesson.hsk_level}
              </Txt>
            </View>
            <Txt variant="heading" className="text-[22px] leading-7">
              {lesson.title}
            </Txt>
            {lesson.topic && (
              <Txt variant="small" className="text-muted">
                {lesson.topic.name}
              </Txt>
            )}
          </View>
          {cover ? (
            <View className="w-2/5 max-w-[180px]">
              <DialogueCover uri={cover} title={lesson.title} />
            </View>
          ) : (
            <View className="h-16 w-16 items-center justify-center rounded-full border border-jade bg-surface">
              <Icon name="headphones" color={colors.jade} size={30} />
            </View>
          )}
        </View>
        <View className="flex-row flex-wrap items-center justify-between gap-3 border-t-2 border-ink p-3">
          <Txt variant="small" className="min-w-0 flex-1 font-body-bold">
            {position}
          </Txt>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`${action}: ${lesson.title}`}
            onPress={onOpen}
            className="min-h-12 flex-row items-center gap-2 rounded-base border border-ink bg-primary px-3 active:opacity-75"
          >
            <Txt variant="small" className="font-body-bold text-on-primary">
              {action}
            </Txt>
            <Icon name="play" color={colors.onPrimary} size={17} />
          </Pressable>
        </View>
      </View>
    </View>
  );
}

export function LessonMap({
  lessons,
  progress,
  featuredSlug,
  page,
  lastPage,
  onOpen,
}: {
  lessons: DialogueSummary[];
  progress: DialogueProgress;
  featuredSlug?: string;
  page: number;
  lastPage: number;
  onOpen(lesson: DialogueSummary): void;
}) {
  const { t } = useT();
  const { colors } = useTheme();
  const completed = lessons.filter((lesson) => progress[lesson.slug]?.completed).length;
  const total = lessons.length;
  return (
    <View className="w-full max-w-[440px] self-center pt-4">
      <View pointerEvents="none" className="absolute bottom-24 left-1/2 top-0 w-1 rounded-full bg-border" />
      {lessons.map((lesson, index) => {
        const saved = progress[lesson.slug];
        return (
          <View key={lesson.id} className={`pb-8 ${index % 2 === 0 ? 'pl-1 pr-8' : 'pl-8 pr-1'}`}>
            <LessonCard
              lesson={lesson}
              featured={lesson.slug === featuredSlug}
              completed={saved?.completed ?? false}
              started={!!saved}
              onOpen={() => onOpen(lesson)}
            />
          </View>
        );
      })}
      <View className="items-center gap-2 rounded-lg bg-bg p-4">
        <View className="h-16 w-16 items-center justify-center rounded-full border-2 border-ink bg-surface">
          <Icon name={completed === total ? 'check' : 'book'} color={colors.jade} size={28} />
        </View>
        <Txt variant="heading" className="text-center">
          {t(lastPage > 1 ? 'dialogue.pageProgress' : 'dialogue.mapProgress')}
        </Txt>
        <Txt variant="small" className="text-center text-muted">
          {t('dialogue.completionCount', { completed, total })}
        </Txt>
        <View
          accessibilityRole="progressbar"
          accessibilityLabel={t('dialogue.completionCount', { completed, total })}
          accessibilityValue={{ min: 0, now: completed, max: total }}
          className="mt-1 h-2 w-full max-w-[192px] overflow-hidden rounded-full bg-border"
        >
          <View className="h-full rounded-full bg-jade" style={{ width: `${(completed / total) * 100}%` }} />
        </View>
        {lastPage > 1 && (
          <Txt variant="small" className="text-muted">
            {t('dialogue.page', { current: page, total: lastPage })}
          </Txt>
        )}
      </View>
    </View>
  );
}

function LessonCard({
  lesson,
  featured,
  completed,
  started,
  onOpen,
}: {
  lesson: DialogueSummary;
  featured: boolean;
  completed: boolean;
  started: boolean;
  onOpen: () => void;
}) {
  const { t } = useT();
  const { colors } = useTheme();
  const description = lesson.description?.trim() || lesson.learning_objectives.find((item) => item.trim());
  const audioLabel =
    lesson.ready_lines_count === 0
      ? t('dialogue.noAudio')
      : lesson.ready_lines_count === lesson.lines_count
        ? t('dialogue.audioReady')
        : t('dialogue.partialAudio', { count: lesson.ready_lines_count });
  const lineCount = t('dialogue.lines', { count: lesson.lines_count });
  const action = t(completed ? 'dialogue.again' : started ? 'dialogue.resume' : 'dialogue.openLesson');
  return (
    <View className="pb-1 pr-1">
      <View pointerEvents="none" className="absolute bottom-0 left-1 right-0 top-1 rounded-lg bg-border" />
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${action}: ${lesson.title}, HSK ${lesson.hsk_level}, ${lineCount}, ${audioLabel}${completed ? `, ${t('dialogue.completed')}` : ''}`}
        onPress={onOpen}
        className={`gap-3 rounded-lg border-2 bg-surface p-4 active:opacity-75 ${featured ? 'border-primary' : 'border-ink'}`}
      >
        <View className="flex-row items-start justify-between gap-2">
          <View className="min-w-0 flex-1 gap-1">
            <Txt variant="label" className="text-muted">
              HSK {lesson.hsk_level}
            </Txt>
            <Txt variant="heading" className="text-lg leading-6">
              {lesson.title}
            </Txt>
          </View>
          <View
            className={`h-9 w-9 items-center justify-center rounded-full border border-border ${featured ? 'bg-primary' : 'bg-jade-soft'}`}
          >
            <Icon
              name={completed ? 'check' : featured ? 'play' : 'chat'}
              color={featured ? colors.onPrimary : colors.jade}
              size={18}
            />
          </View>
        </View>
        {description && (
          <View className="rounded-base border border-border bg-soft px-3 py-2">
            <Txt variant="small" numberOfLines={3}>
              {description}
            </Txt>
          </View>
        )}
        <View className="flex-row flex-wrap gap-2">
          <View className="rounded-full bg-soft px-2.5 py-1">
            <Txt variant="label" className="text-muted">
              {lineCount}
            </Txt>
          </View>
          <View className={`rounded-full px-2.5 py-1 ${completed ? 'bg-jade-soft' : 'bg-soft'}`}>
            <Txt variant="label" className={completed ? 'text-jade' : 'text-muted'}>
              {completed ? t('dialogue.completed') : audioLabel}
            </Txt>
          </View>
          {lesson.topic && (
            <View className="rounded-full border border-border px-2.5 py-1">
              <Txt variant="label" className="text-muted">
                {lesson.topic.name}
              </Txt>
            </View>
          )}
        </View>
        {featured && (
          <View className="flex-row items-center gap-1 border-t border-border pt-2">
            <Txt variant="small" className="font-body-bold text-primary">
              {action}
            </Txt>
            <Icon name="chevron" color={colors.primary} size={16} />
          </View>
        )}
      </Pressable>
    </View>
  );
}
