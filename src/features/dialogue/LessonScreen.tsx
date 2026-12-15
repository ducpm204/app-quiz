import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { Button, Txt } from '@/components/ui';
import { useT } from '@/store/settings';
import { useTheme } from '@/theme';
import type { DialogueLesson } from '@/services/api';
import { Icon, type IconName } from './Icon';
import { useDialogue, useDialogueProgress } from './hooks';
import { clampLine, isOwnTurn, type PracticeMode } from './practice';
import { usePracticeAudio } from './usePracticeAudio';
import { StudyBackground } from '@/theme/StudyBackground';
import { DialogueCover } from './DialogueCover';
import { usePreferences } from '@/store/preferences';
import { characterTones } from '@/features/profile/tones';

export default function LessonScreen({ slug }: { slug: string }) {
  const { t } = useT();
  const { colors } = useTheme();
  const query = useDialogue(slug);
  return (
    <SafeAreaView className="flex-1 bg-bg">
      <StudyBackground />
      {query.data ? (
        <Practice key={query.data.id} lesson={query.data} />
      ) : (
        <View className="w-full max-w-[680px] flex-1 gap-6 self-center p-6">
          <Back />
          {query.isPending ? (
            <ActivityIndicator color={colors.primary} accessibilityLabel={t('dialogue.loading')} />
          ) : (
            <>
              <Txt accessibilityRole="alert">{t('dialogue.error')}</Txt>
              <Button
                title={t('dialogue.retry')}
                onPress={() => {
                  void query.refetch();
                }}
              />
            </>
          )}
        </View>
      )}
    </SafeAreaView>
  );
}

function Back() {
  const { t } = useT();
  const { colors } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={t('dialogue.back')}
      onPress={() => {
        if (router.canGoBack()) router.back();
        else router.replace('/(tabs)/dialogues');
      }}
      className="min-h-12 flex-row items-center gap-1 self-start pr-3"
    >
      <Icon name="back" color={colors.ink} size={20} />
      <Txt variant="small" className="font-body-bold">
        {t('dialogue.title')}
      </Txt>
    </Pressable>
  );
}
function Control({
  icon,
  label,
  onPress,
  disabled = false,
  primary = false,
  busy = false,
}: {
  icon: IconName;
  label: string;
  onPress: () => void;
  disabled?: boolean;
  primary?: boolean;
  busy?: boolean;
}) {
  const { colors } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled, busy }}
      aria-disabled={disabled}
      aria-busy={busy}
      disabled={disabled}
      onPress={onPress}
      className={`min-h-12 min-w-12 items-center justify-center rounded-base px-3 active:opacity-80 disabled:opacity-35 ${primary ? 'flex-1 flex-row gap-2 bg-primary' : 'bg-soft'}`}
    >
      {busy ? (
        <ActivityIndicator color={primary ? colors.onPrimary : colors.ink} />
      ) : (
        <Icon name={icon} color={primary ? colors.onPrimary : colors.ink} size={22} />
      )}
      {primary && <Txt className="shrink font-body-bold text-on-primary">{label}</Txt>}
    </Pressable>
  );
}
function Practice({ lesson }: { lesson: DialogueLesson }) {
  const { preferences } = usePreferences();
  const { t } = useT();
  const { colors } = useTheme();
  const { progress, ready, save, storageError } = useDialogueProgress();
  const [index, setIndex] = useState(0);
  const [mode, setMode] = useState<PracticeMode>('listen');
  const [speakerId, setSpeakerId] = useState<number | null>(lesson.speakers[0]?.id ?? null);
  const [pinyin, setPinyin] = useState(false);
  const [translation, setTranslation] = useState(true);
  const [finished, setFinished] = useState(false);
  const restored = useRef(false);
  const scroll = useRef<ScrollView>(null);
  const positions = useRef<Record<number, number>>({});
  const transcriptTop = useRef(0);
  const scrollToCurrentLine = useCallback(() => {
    const position = positions.current[index];
    if (position !== undefined) {
      scroll.current?.scrollTo({ y: Math.max(0, transcriptTop.current + position - 12), animated: false });
    }
  }, [index]);
  const line = lesson.lines[index];
  const ownTurn = isOwnTurn(mode, speakerId, line);
  const audio = usePracticeAudio({
    lines: lesson.lines,
    index,
    mode,
    speakerId,
    onNext: () => {
      if (index < lesson.lines.length - 1) setIndex((i) => i + 1);
      else {
        audio.stop();
        setFinished(true);
        save(lesson.slug, index, true, true);
      }
    },
  });
  useEffect(() => {
    if (!ready || restored.current) return;
    restored.current = true;
    setIndex(clampLine(progress[lesson.slug]?.index ?? 0, lesson.lines.length));
  }, [ready, progress, lesson.slug, lesson.lines.length]);
  useEffect(() => {
    if (!ready || !restored.current) return;
    const timeout = setTimeout(
      () => save(lesson.slug, index, finished || (progress[lesson.slug]?.completed ?? false)),
      400,
    );
    return () => clearTimeout(timeout);
    // Persist position after hydration, not on every storage response.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index, ready, finished, lesson.slug, save]);
  useEffect(() => {
    if (!restored.current) return;
    const frame = requestAnimationFrame(scrollToCurrentLine);
    return () => cancelAnimationFrame(frame);
  }, [index, mode, speakerId, scrollToCurrentLine]);
  const selectLine = (next: number) => {
    audio.reset();
    setIndex(clampLine(next, lesson.lines.length));
    setFinished(false);
    if (
      preferences.autoplay &&
      lesson.lines[next]?.audio_url &&
      !isOwnTurn(mode, speakerId, lesson.lines[next])
    )
      audio.continueSequence();
  };
  const finish = () => {
    audio.stop();
    setFinished(true);
    save(lesson.slug, index, true, true);
  };
  const chooseMode = (next: PracticeMode) => {
    audio.reset();
    setMode(next);
  };
  const unavailable = !line?.audio_url;
  const blocked = audio.busy || audio.recording.isRecording;
  return (
    <View className="flex-1">
      <View className="w-full max-w-[720px] self-center px-5">
        <Back />
      </View>
      <ScrollView
        ref={scroll}
        className="flex-1"
        contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 24 }}
      >
        <View className="w-full max-w-[680px] gap-5 self-center">
          <View className="gap-2 pb-1">
            <View className="flex-row flex-wrap items-center gap-2">
              <View className="rounded-md bg-primary-soft px-2.5 py-1">
                <Txt variant="label" className="text-primary">
                  HSK {lesson.hsk_level}
                </Txt>
              </View>
              <Txt variant="small" className="text-muted">
                {t('dialogue.lines', { count: lesson.lines_count })}
                {lesson.topic ? ` · ${lesson.topic.name}` : ''}
              </Txt>
            </View>
            <Txt variant="heading" className="text-[27px] leading-9">
              {lesson.title}
            </Txt>
            {lesson.preview && (
              <Txt variant="small" className="text-muted">
                {t('dialogue.preview')}
              </Txt>
            )}
          </View>
          {lesson.image_url && <DialogueCover uri={lesson.image_url} title={lesson.title} />}
          <View className="gap-3">
            <View
              className="flex-row rounded-lg border border-border bg-soft p-1"
              accessibilityRole="tablist"
            >
              {(['listen', 'repeat', 'roleplay'] as const).map((value) => (
                <Pressable
                  key={value}
                  accessibilityRole="tab"
                  accessibilityState={{ selected: mode === value, disabled: blocked }}
                  aria-selected={mode === value}
                  aria-disabled={blocked}
                  disabled={blocked}
                  onPress={() => chooseMode(value)}
                  className={`min-h-12 flex-1 items-center justify-center rounded-base px-1 active:opacity-80 ${mode === value ? 'bg-surface' : ''}`}
                >
                  <Txt
                    variant="small"
                    className={mode === value ? 'font-body-bold text-primary' : 'text-muted'}
                  >
                    {t(`dialogue.${value}`)}
                  </Txt>
                </Pressable>
              ))}
            </View>
            <Txt variant="small" className="text-muted">
              {t(
                mode === 'listen'
                  ? 'dialogue.listenHint'
                  : mode === 'repeat'
                    ? 'dialogue.repeatHint'
                    : 'dialogue.roleHint',
              )}
            </Txt>
            {mode === 'roleplay' && (
              <View className="flex-row flex-wrap gap-2">
                {lesson.speakers.map((s) => (
                  <Pressable
                    key={s.id}
                    disabled={blocked}
                    onPress={() => {
                      audio.reset();
                      setSpeakerId(s.id);
                    }}
                    accessibilityRole="button"
                    accessibilityLabel={`${s.code} · ${s.name}`}
                    accessibilityState={{ selected: speakerId === s.id }}
                    aria-pressed={speakerId === s.id}
                    className={`min-h-12 flex-row items-center gap-2 rounded-base border px-4 ${speakerId === s.id ? 'border-jade bg-jade-soft' : 'border-border bg-surface'}`}
                  >
                    <Txt className={speakerId === s.id ? 'font-body-bold text-jade' : ''}>
                      {s.code} · {s.name}
                      {speakerId === s.id ? ` · ${t('dialogue.you')}` : ''}
                    </Txt>
                  </Pressable>
                ))}
              </View>
            )}
          </View>
          <View className="flex-row flex-wrap gap-2 border-y border-border py-1">
            {(
              [
                ...(preferences.pinyin === 'demand'
                  ? [{ key: 'dialogue.pinyin', value: pinyin, change: setPinyin } as const]
                  : []),
                { key: 'dialogue.translation', value: translation, change: setTranslation },
              ] as const
            ).map((toggle) => (
              <Pressable
                key={toggle.key}
                accessibilityRole="switch"
                accessibilityState={{ checked: toggle.value }}
                aria-checked={toggle.value}
                onPress={() => toggle.change(!toggle.value)}
                className="min-h-12 flex-row items-center gap-2 pr-4"
              >
                <View
                  className={`h-5 w-5 items-center justify-center rounded border ${toggle.value ? 'border-jade bg-jade' : 'border-muted'}`}
                >
                  {toggle.value && <Icon name="check" color={colors.onPrimary} size={15} />}
                </View>
                <Txt variant="small">{t(toggle.key)}</Txt>
              </Pressable>
            ))}
          </View>
          <View
            onLayout={(event) => {
              transcriptTop.current = event.nativeEvent.layout.y;
              if (restored.current && (index > 0 || mode !== 'listen'))
                requestAnimationFrame(scrollToCurrentLine);
            }}
            className="gap-3"
          >
            {lesson.lines.map((item, i) => {
              const speaker = lesson.speakers.find((s) => s.id === item.speaker_id);
              const active = index === i;
              const yours = isOwnTurn(mode, speakerId, item);
              return (
                <Pressable
                  key={item.id}
                  disabled={blocked}
                  onLayout={(event) => {
                    positions.current[i] = event.nativeEvent.layout.y;
                    if (restored.current && i === index && (index > 0 || mode !== 'listen'))
                      requestAnimationFrame(scrollToCurrentLine);
                  }}
                  onPress={() => selectLine(i)}
                  accessibilityRole="button"
                  accessibilityState={{ selected: active, disabled: blocked }}
                  aria-pressed={active}
                  aria-disabled={blocked}
                  accessibilityLabel={`${t('dialogue.read', { current: i + 1 })}, ${speaker?.name ?? ''}: ${item.text}`}
                  className={`gap-2.5 rounded-lg border p-4 active:opacity-80 ${active ? (yours ? 'border-jade bg-jade-soft' : 'border-primary bg-primary-soft') : 'border-transparent bg-transparent'}`}
                >
                  <View className="flex-row items-center justify-between gap-2">
                    <View className="flex-1 flex-row flex-wrap items-center gap-2">
                      <View
                        className={`h-6 w-6 items-center justify-center rounded-full ${speaker?.code === 'A' ? 'bg-primary-soft' : 'bg-jade-soft'}`}
                      >
                        <Txt variant="label" className={speaker?.code === 'A' ? 'text-primary' : 'text-jade'}>
                          {speaker?.code}
                        </Txt>
                      </View>
                      <Txt variant="small" className="font-body-bold text-muted">
                        {speaker?.name}
                        {yours ? ` · ${t('dialogue.you')}` : ''}
                      </Txt>
                    </View>
                    <Txt variant="label" className="text-muted">
                      {String(i + 1).padStart(2, '0')}
                    </Txt>
                  </View>
                  <Txt className="text-[27px] leading-[42px]">
                    {preferences.toneColors
                      ? characterTones(item.text, item.pinyin).map(({ char, tone }, index) => (
                          <Txt
                            key={index}
                            className="text-[27px] leading-[42px]"
                            style={{
                              color: tone
                                ? colors[`tone${tone}` as 'tone1' | 'tone2' | 'tone3' | 'tone4']
                                : colors.ink,
                            }}
                          >
                            {char}
                          </Txt>
                        ))
                      : item.text}
                  </Txt>
                  {(preferences.pinyin === 'always' || (preferences.pinyin === 'demand' && pinyin)) && (
                    <Txt className={`text-base leading-7 ${active ? 'text-primary' : 'text-muted'}`}>
                      {item.pinyin}
                    </Txt>
                  )}
                  {translation && <Txt className="text-muted">{item.translation_vi}</Txt>}
                  {active && item.pronunciation_note_vi && translation && (
                    <Txt variant="small" className="text-jade">
                      {item.pronunciation_note_vi}
                    </Txt>
                  )}
                </Pressable>
              );
            })}
          </View>
          {lesson.lines.length > 0 && !finished && (
            <Button secondary title={t('dialogue.finish')} onPress={finish} disabled={blocked} />
          )}
          {finished && (
            <View className="items-center gap-4 rounded-lg bg-jade-soft p-5">
              <Icon name="check" color={colors.jade} size={32} />
              <Txt variant="heading" className="text-center">
                {t('dialogue.finished')}
              </Txt>
              <Txt className="text-center text-muted">{t('dialogue.finishHint')}</Txt>
              <Button
                secondary
                title={t('dialogue.again')}
                onPress={() => {
                  selectLine(0);
                }}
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
      {line && (
        <View className="border-t border-border bg-nav px-5 pb-3 pt-3">
          <View className="w-full max-w-[680px] gap-3 self-center">
            <View className="flex-row flex-wrap items-center justify-between gap-x-3">
              <Txt variant="small" className="font-body-bold text-muted">
                {t('dialogue.line', { current: index + 1, total: lesson.lines.length })}
              </Txt>
              <View className="flex-row gap-1">
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`${t('dialogue.speed')}: ${audio.speed}×`}
                  onPress={() => audio.setSpeed(audio.speed === 1 ? 0.75 : 1)}
                  className="min-h-12 min-w-12 items-center justify-center"
                >
                  <Txt variant="small" className="font-body-bold">
                    {audio.speed}×
                  </Txt>
                </Pressable>
                <Pressable
                  accessibilityRole="switch"
                  accessibilityLabel={t('dialogue.loop')}
                  accessibilityState={{ checked: audio.loop }}
                  aria-checked={audio.loop}
                  onPress={() => audio.setLoop(!audio.loop)}
                  className={`min-h-12 min-w-12 items-center justify-center rounded-base ${audio.loop ? 'bg-jade-soft' : ''}`}
                >
                  <Icon name="repeat" color={audio.loop ? colors.jade : colors.muted} size={20} />
                </Pressable>
              </View>
            </View>
            {audio.error && (
              <Txt accessibilityRole="alert" variant="small" className="text-danger">
                {t(audio.error)}
              </Txt>
            )}
            {!audio.error && (unavailable || ownTurn || audio.recording.isRecording) && (
              <Txt
                variant="small"
                className={ownTurn ? 'text-jade' : 'text-muted'}
                accessibilityLiveRegion="polite"
              >
                {t(
                  audio.recording.isRecording
                    ? 'dialogue.recording'
                    : ownTurn
                      ? 'dialogue.yourTurn'
                      : 'dialogue.missingAudio',
                )}
              </Txt>
            )}
            <View className="flex-row items-center gap-3">
              <Control
                icon="previous"
                label={t('dialogue.previous')}
                disabled={index === 0 || blocked}
                onPress={() => selectLine(index - 1)}
              />
              {ownTurn ? (
                <Control
                  icon="check"
                  primary
                  label={t('dialogue.nextTurn')}
                  disabled={blocked}
                  onPress={() => {
                    if (index === lesson.lines.length - 1) finish();
                    else {
                      audio.continueSequence();
                      setIndex((i) => i + 1);
                    }
                  }}
                />
              ) : (
                <Control
                  icon={audio.playing ? 'pause' : 'play'}
                  label={t(audio.playing ? 'dialogue.pause' : 'dialogue.play')}
                  primary
                  disabled={unavailable || blocked || !ready}
                  busy={audio.buffering}
                  onPress={() => {
                    void audio.play();
                  }}
                />
              )}
              <Control
                icon="next"
                label={t('dialogue.next')}
                disabled={index === lesson.lines.length - 1 || blocked}
                onPress={() => selectLine(index + 1)}
              />
            </View>
            {mode !== 'listen' && (
              <View className="gap-1">
                <View className="flex-row flex-wrap gap-2">
                  <Pressable
                    accessibilityRole="button"
                    disabled={audio.busy}
                    onPress={() => {
                      void audio.record();
                    }}
                    className={`min-h-12 flex-row items-center justify-center gap-2 rounded-lg border px-3 ${audio.recording.isRecording ? 'border-primary bg-primary-soft' : 'border-border bg-surface'}`}
                  >
                    <Icon
                      name={audio.recording.isRecording ? 'stop' : 'mic'}
                      color={colors.primary}
                      size={18}
                    />
                    <Txt variant="small" className="font-body-bold text-primary">
                      {t(audio.recording.isRecording ? 'dialogue.stopRecord' : 'dialogue.record')}
                    </Txt>
                  </Pressable>
                  {audio.recordingUri && (
                    <Pressable
                      accessibilityRole="button"
                      onPress={() => {
                        void audio.playRecording();
                      }}
                      className="min-h-12 flex-row items-center gap-2 rounded-lg bg-soft px-3"
                    >
                      <Icon name={audio.ownPlaying ? 'pause' : 'play'} color={colors.ink} size={18} />
                      <Txt variant="small">{t('dialogue.playRecording')}</Txt>
                    </Pressable>
                  )}
                </View>
                <Txt variant="small" className="text-muted">
                  {t('dialogue.recordHint')}
                </Txt>
              </View>
            )}
          </View>
        </View>
      )}
    </View>
  );
}
