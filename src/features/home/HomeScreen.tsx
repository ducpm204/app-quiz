import { router } from 'expo-router';
import { Pressable, View } from 'react-native';
import { Brand, Button, Card, Notice, Screen, Txt } from '@/components/ui';
import { useSession } from '@/store/session';
import { useT } from '@/store/settings';
import { useDialogue, useDialogueProgress } from '@/features/dialogue/hooks';
import { latestUnfinishedLesson } from '@/features/dialogue/practice';
import { ResumeLesson } from '@/features/dialogue/LessonMap';
import { activityStats, dueLessons, greetingKey } from './activity';
import { useHomeActivity } from './useHomeActivity';
import { usePreferences } from '@/store/preferences';

export default function HomeScreen() {
  const { t } = useT();
  const { user } = useSession();
  const { preferences } = usePreferences();
  const { progress, ready, storageError } = useDialogueProgress();
  const daily = useHomeActivity(user?.id);
  const slug = latestUnfinishedLesson(progress);
  const lesson = useDialogue(slug ?? '', !!slug);
  const name = user?.first_name || user?.user_name || '';
  const { today, streak } = activityStats(daily.activity, daily.now);
  const entries = Object.entries(progress);
  const completed = entries.filter(([, item]) => item.completed).length;
  const due = dueLessons(progress, daily.now, preferences.reviewHours);
  const openLesson = (value: string) =>
    router.push({ pathname: '/dialogue/[slug]', params: { slug: value } });

  return (
    <Screen>
      <Brand />
      <View className="flex-row items-center gap-4">
        <View className="min-w-0 flex-1 gap-1">
          <Txt variant="small" className="text-jade">
            {t(greetingKey(daily.now))}
          </Txt>
          <Txt variant="title">{name}</Txt>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('common.account')}
          onPress={() => router.navigate('/profile')}
          className="h-14 w-14 items-center justify-center rounded-full border border-jade bg-jade-soft"
        >
          <Txt variant="heading" className="text-jade">
            {[...name.trim()][0]?.toUpperCase() || '?'}
          </Txt>
        </Pressable>
      </View>
      {(storageError || daily.error) && <Notice message={t('dialogue.storageError')} />}
      <Card className="gap-3 bg-jade-soft">
        <Txt variant="heading">{t('home.dailyGoal')}</Txt>
        <Txt className="text-jade">
          {daily.ready && !daily.error
            ? t('home.goalProgress', { count: today, goal: daily.activity.goal })
            : '…'}
        </Txt>
        <Txt variant="small">{t('home.goalHint')}</Txt>
        <Txt variant="small">{t('account.minutes', { count: preferences.studyMinutes })}</Txt>
        <View
          accessibilityRole="progressbar"
          accessibilityLabel={t('home.dailyGoal')}
          accessibilityValue={{ min: 0, max: daily.activity.goal, now: Math.min(today, daily.activity.goal) }}
          className="h-2 overflow-hidden rounded-full bg-border"
        >
          <View
            className="h-full bg-jade"
            style={{ width: `${Math.min(100, (today / daily.activity.goal) * 100)}%` }}
          />
        </View>
        <View
          accessibilityRole="radiogroup"
          accessibilityLabel={t('home.dailyGoal')}
          className="flex-row gap-2"
        >
          {[1, 3, 5].map((goal) => (
            <Pressable
              key={goal}
              accessibilityRole="radio"
              accessibilityState={{
                checked: goal === daily.activity.goal,
                disabled: !daily.ready || daily.saving,
              }}
              aria-checked={goal === daily.activity.goal}
              disabled={!daily.ready || daily.saving}
              onPress={() => void daily.changeGoal(goal)}
              className={`min-h-12 flex-1 items-center justify-center rounded-base border ${goal === daily.activity.goal ? 'border-jade bg-surface' : 'border-border'}`}
            >
              <Txt variant="label">{t('home.goalChoice', { count: goal })}</Txt>
            </Pressable>
          ))}
        </View>
        {today >= daily.activity.goal && <Txt className="font-body-bold text-jade">{t('home.goalDone')}</Txt>}
      </Card>
      <Txt variant="heading">{t('home.continue')}</Txt>
      {lesson.data ? (
        <ResumeLesson
          lesson={lesson.data}
          progress={progress[lesson.data.slug]}
          onOpen={() => openLesson(lesson.data.slug)}
        />
      ) : (
        <Card>
          <Txt className="text-muted">
            {t(ready && !slug ? 'home.noContinue' : lesson.isError ? 'dialogue.error' : 'dialogue.loading')}
          </Txt>
          <Button
            title={t(slug ? 'dialogue.retry' : 'dialogue.openLesson')}
            onPress={() => (slug ? void lesson.refetch() : router.navigate('/dialogues'))}
          />
        </Card>
      )}
      <Card>
        <Txt variant="heading">{t('home.dailyReview')}</Txt>
        <Txt className="text-muted">
          {ready
            ? t(due.length ? 'home.reviewDue' : 'home.reviewEmpty', { count: due.length })
            : t('dialogue.loading')}
        </Txt>
        <Txt variant="small" className="text-muted">
          {t('account.hours', { count: preferences.reviewHours })}
        </Txt>
        {due[0] && <Button title={t('home.reviewNow')} onPress={() => openLesson(due[0][0])} />}
      </Card>
      <Card>
        <Txt variant="heading">{t('home.path')}</Txt>
        <Txt className="text-muted">{t('home.pathHint')}</Txt>
        {lesson.data && (
          <Txt variant="label">
            HSK {lesson.data.hsk_level} · {lesson.data.title}
          </Txt>
        )}
        <Button secondary title={t('dialogue.mapTitle')} onPress={() => router.navigate('/dialogues')} />
      </Card>
      <Txt variant="heading">{t('home.quickActions')}</Txt>
      <View className="flex-row flex-wrap gap-3">
        <View className="min-w-[120px] flex-1">
          <Button secondary title={t('common.exercises')} onPress={() => router.navigate('/exercises')} />
        </View>
        <View className="min-w-[120px] flex-1">
          <Button secondary title={t('home.search')} onPress={() => router.navigate('/search')} />
        </View>
        <View className="min-w-[120px] flex-1">
          <Button secondary title={t('dialogue.tab')} onPress={() => router.navigate('/dialogues')} />
        </View>
        <View className="min-w-[120px] flex-1">
          <Button secondary title={t('common.history')} onPress={() => router.navigate('/history')} />
        </View>
      </View>
      <Card>
        <Txt variant="heading">{t('home.learningProgress')}</Txt>
        <Txt>{ready ? t('home.completedLessons', { count: completed }) : '…'}</Txt>
        <Txt className="text-muted">
          {ready ? t('home.ongoingLessons', { count: entries.length - completed }) : '…'}
        </Txt>
      </Card>
      <Card className="bg-gold-soft">
        <Txt variant="heading">{t('home.streak')}</Txt>
        <Txt variant="title">
          {daily.ready && !daily.error ? t('home.streakDays', { count: streak }) : '…'}
        </Txt>
        <Txt variant="small" className="text-muted">
          {t('home.streakHint')}
        </Txt>
      </Card>
    </Screen>
  );
}
