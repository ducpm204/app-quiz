import { useT } from '@/store/settings';
import { router, useNavigation } from 'expo-router';
import { usePreventRemove } from 'expo-router/react-navigation';
import { useEffect, useRef, useState } from 'react';
import { Modal, Platform, Pressable, View } from 'react-native';

import { Brand, Button, Card, Field, Notice, Screen, Txt } from '@/components/ui';
import { ApiError, HSK_LEVELS, type FieldErrors } from '@/services/api';
import {
  newQuestion,
  quizPayload,
  removeAnswer,
  validateQuiz,
  type DraftQuestion,
  type QuizDraft,
} from './editor';
import TopicPicker from './TopicPicker';
import { useCreateQuiz } from './hooks';

type Confirmation = { title: string; message: string; run: () => void };

export function CreateQuizScreen() {
  const { t } = useT();
  const navigation = useNavigation();
  const nextKey = useRef(2);
  const [draft, setDraft] = useState<QuizDraft>({
    title: '',
    summary: '',
    level: undefined,
    questions: [newQuestion(1)],
  });
  const [step, setStep] = useState<'details' | 'questions' | 'review'>('details');
  const [active, setActive] = useState(0);
  const [fields, setFields] = useState<FieldErrors>({});
  const [error, setError] = useState('');
  const [confirmation, setConfirmation] = useState<Confirmation | null>(null);
  const submitting = useRef(false);
  const create = useCreateQuiz();
  const busy = create.isPending;
  const question = draft.questions[active];
  const dirty = !!(
    draft.title ||
    draft.summary ||
    draft.level ||
    draft.topic_id ||
    draft.questions.length > 1 ||
    draft.questions.some((q) => q.content || q.answers.some(Boolean) || q.correct !== null)
  );

  usePreventRemove((dirty || busy) && !create.isSuccess, ({ data }) => {
    if (busy) return;
    setConfirmation({
      title: t('create.leaveTitle'),
      message: t('create.leaveHint'),
      run: () => navigation.dispatch(data.action),
    });
  });
  useEffect(() => {
    if (Platform.OS !== 'web' || !dirty || create.isSuccess) return;
    const beforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = '';
    };
    window.addEventListener('beforeunload', beforeUnload);
    return () => window.removeEventListener('beforeunload', beforeUnload);
  }, [dirty, create.isSuccess]);
  useEffect(() => {
    if (create.isSuccess) router.replace({ pathname: '/quiz/[id]', params: { id: String(create.data.id) } });
  }, [create.isSuccess, create.data]);

  function clearFeedback() {
    setFields({});
    setError('');
  }
  function updateQuestion(patch: Partial<DraftQuestion>) {
    clearFeedback();
    setDraft((prev) => ({
      ...prev,
      questions: prev.questions.map((q, i) => (i === active ? { ...q, ...patch } : q)),
    }));
  }
  function review() {
    const validation = validateQuiz(draft, t);
    setFields(validation);
    setError('');
    if (validation.title || validation.summary || validation.level || validation.topic_id) {
      setStep('details');
      return;
    }
    const first = Object.keys(validation).find((key) => key.startsWith('questions.'));
    if (first) {
      setActive(Number(first.split('.')[1]));
      setStep('questions');
      return;
    }
    if (validation.questions) return;
    setStep('review');
  }
  async function publish() {
    if (submitting.current) return;
    const validation = validateQuiz(draft, t);
    if (Object.keys(validation).length) {
      review();
      return;
    }
    submitting.current = true;
    setError('');
    setFields({});
    try {
      await create.mutateAsync(quizPayload(draft));
    } catch (caught) {
      if (caught instanceof ApiError) {
        setError(caught.localizedMessage(t));
        setFields(caught.fields);
      } else setError(t('create.failed'));
    } finally {
      submitting.current = false;
    }
  }

  return (
    <Screen key={`${step}-${active}`}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('create.leave')}
        disabled={busy}
        onPress={() => (router.canGoBack() ? router.back() : router.replace('/(tabs)/home'))}
        className="min-h-12 justify-center"
      >
        <Txt className="font-body-bold text-primary">{t('common.back')}</Txt>
      </Pressable>
      <Brand />
      <View className="gap-2">
        <Txt variant="label" className="text-primary">
          {t('create.tagline')}
        </Txt>
        <Txt variant="title">{t('create.title')}</Txt>
        <Txt className="text-muted">{t('create.description')}</Txt>
      </View>
      <View className="flex-row gap-2">
        {(['details', 'questions', 'review'] as const).map((value, i) => (
          <Pressable
            key={value}
            accessibilityRole="button"
            accessibilityState={{ selected: step === value, disabled: busy }}
            aria-pressed={step === value}
            disabled={busy}
            onPress={() => (value === 'review' ? review() : setStep(value))}
            className={
              'min-h-12 flex-1 items-center justify-center rounded-base border p-2 ' +
              (step === value ? 'border-primary bg-primary-soft' : 'border-border bg-surface')
            }
          >
            <Txt variant="label" className={step === value ? 'text-primary' : 'text-muted'}>
              {i + 1}. {[t('create.details'), t('create.questions'), t('create.review')][i]}
            </Txt>
          </Pressable>
        ))}
      </View>
      {error ? <Notice message={error} /> : null}
      {Object.keys(fields).length ? <Notice message={Object.values(fields).join('\n')} /> : null}
      {step === 'details' ? (
        <Card>
          <Txt variant="heading">{t('create.startTopic')}</Txt>
          <TopicPicker
            value={draft.topic_id}
            emptyLabel={t('create.noTopic')}
            disabled={busy}
            onChange={(topic_id) => {
              clearFeedback();
              setDraft((prev) => ({ ...prev, topic_id }));
            }}
          />
          <Field
            label={t('create.quizName')}
            placeholder={t('create.nameExample')}
            value={draft.title}
            maxLength={75}
            editable={!busy}
            error={fields.title}
            onChangeText={(title) => {
              clearFeedback();
              setDraft((prev) => ({ ...prev, title }));
            }}
          />
          <Field
            label={t('create.summary')}
            placeholder={t('create.summaryHint')}
            value={draft.summary}
            maxLength={75}
            multiline
            editable={!busy}
            error={fields.summary}
            onChangeText={(summary) => {
              clearFeedback();
              setDraft((prev) => ({ ...prev, summary }));
            }}
          />
          <Txt variant="label" className="text-muted">
            {t('create.hskLevel')}
          </Txt>
          <View className="flex-row flex-wrap gap-2">
            {[undefined, ...HSK_LEVELS].map((level) => (
              <Pressable
                key={level ?? 'all'}
                accessibilityRole="radio"
                accessibilityLabel={level ?? t('common.ungraded')}
                accessibilityState={{ checked: draft.level === level, disabled: busy }}
                aria-checked={draft.level === level}
                disabled={busy}
                onPress={() => {
                  clearFeedback();
                  setDraft((prev) => ({ ...prev, level }));
                }}
                className={
                  'min-h-12 justify-center rounded-base border px-4 py-2 ' +
                  (draft.level === level ? 'border-jade bg-jade-soft' : 'border-border bg-surface')
                }
              >
                <Txt variant="label" className={draft.level === level ? 'text-jade' : 'text-muted'}>
                  {level ?? t('common.ungraded')}
                </Txt>
              </Pressable>
            ))}
          </View>
          <Button
            title={t('create.writeQuestions')}
            disabled={busy}
            onPress={() => {
              const validation = validateQuiz(draft, t);
              setFields(
                Object.fromEntries(
                  Object.entries(validation).filter(([key]) => !key.startsWith('questions')),
                ),
              );
              if (!validation.title && !validation.summary && !validation.level && !validation.topic_id)
                setStep('questions');
            }}
          />
        </Card>
      ) : step === 'questions' ? (
        <>
          <View className="flex-row flex-wrap gap-2">
            {draft.questions.map((q, i) => (
              <Pressable
                key={q.key}
                accessibilityRole="button"
                accessibilityLabel={t('create.editQuestion', { number: i + 1 })}
                accessibilityState={{ selected: active === i }}
                aria-pressed={active === i}
                disabled={busy}
                onPress={() => setActive(i)}
                className={
                  'min-h-12 min-w-12 items-center justify-center rounded-base border ' +
                  (active === i ? 'border-primary bg-primary-soft' : 'border-border bg-surface')
                }
              >
                <Txt variant="label">{i + 1}</Txt>
              </Pressable>
            ))}
          </View>
          <Card key={question.key}>
            <View className="flex-row items-center justify-between gap-3">
              <Txt variant="heading">
                {t('common.questionProgress', { number: active + 1, total: draft.questions.length })}
              </Txt>
              {draft.questions.length > 1 ? (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={t('create.deleteQuestionNumber', { number: active + 1 })}
                  disabled={busy}
                  className="min-h-12 justify-center"
                  onPress={() =>
                    setConfirmation({
                      title: t('create.deleteQuestionTitle'),
                      message: t('create.deleteQuestionHint'),
                      run: () => {
                        setDraft((prev) => ({
                          ...prev,
                          questions: prev.questions.filter((q) => q.key !== question.key),
                        }));
                        setActive(Math.max(0, active - 1));
                        clearFeedback();
                      },
                    })
                  }
                >
                  <Txt variant="label" className="text-danger">
                    {t('create.deleteQuestion')}
                  </Txt>
                </Pressable>
              ) : null}
            </View>
            <Field
              label={t('create.questionContent', { number: active + 1 })}
              placeholder={t('create.questionExample')}
              multiline
              value={question.content}
              maxLength={2000}
              editable={!busy}
              error={fields[`questions.${active}.content`]}
              onChangeText={(content) => updateQuestion({ content })}
            />
            <Txt variant="small" className="text-muted">
              {t('create.answerHint')}
            </Txt>
            <View
              accessibilityRole="radiogroup"
              accessibilityLabel={t('create.chooseCorrect')}
              className="gap-4"
            >
              {question.answers.map((answer, i) => (
                <View key={i} className="gap-1">
                  <Field
                    label={t('create.answer', { letter: String.fromCharCode(65 + i) })}
                    value={answer}
                    multiline
                    maxLength={500}
                    editable={!busy}
                    error={fields[`questions.${active}.answers.${i}.content`]}
                    onChangeText={(content) =>
                      updateQuestion({ answers: question.answers.map((a, j) => (j === i ? content : a)) })
                    }
                  />
                  <View className="flex-row items-center justify-between gap-2">
                    <Pressable
                      accessibilityRole="radio"
                      accessibilityLabel={t('create.markCorrect', { letter: String.fromCharCode(65 + i) })}
                      accessibilityState={{ checked: question.correct === i }}
                      aria-checked={question.correct === i}
                      disabled={busy}
                      onPress={() => updateQuestion({ correct: i })}
                      className="min-h-12 flex-row items-center gap-2 py-2"
                    >
                      <Txt className={question.correct === i ? 'font-body-bold text-jade' : 'text-muted'}>
                        {question.correct === i ? t('create.isCorrect') : t('create.setCorrect')}
                      </Txt>
                    </Pressable>
                    {question.answers.length > 2 ? (
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel={t('create.removeAnswer', { letter: String.fromCharCode(65 + i) })}
                        disabled={busy}
                        className="min-h-12 justify-center"
                        onPress={() =>
                          setConfirmation({
                            title: t('create.deleteAnswerTitle'),
                            message: t('create.deleteAnswerHint'),
                            run: () => updateQuestion(removeAnswer(question, i)),
                          })
                        }
                      >
                        <Txt variant="label" className="text-danger">
                          {t('common.delete')}
                        </Txt>
                      </Pressable>
                    ) : null}
                  </View>
                </View>
              ))}
            </View>
            {question.answers.length < 4 ? (
              <Button
                title={t('create.addAnswer')}
                secondary
                disabled={busy}
                onPress={() => updateQuestion({ answers: [...question.answers, ''] })}
              />
            ) : null}
          </Card>
          <Button
            title={t('create.addQuestion', { count: draft.questions.length })}
            secondary
            disabled={busy || draft.questions.length >= 30}
            onPress={() => {
              clearFeedback();
              const key = nextKey.current++;
              setDraft((prev) => ({ ...prev, questions: [...prev.questions, newQuestion(key)] }));
              setActive(draft.questions.length);
            }}
          />
          <Button title={t('create.reviewQuiz')} disabled={busy} onPress={review} />
        </>
      ) : (
        <>
          <Card>
            <Txt variant="label" className="text-jade">
              {draft.level ?? t('common.ungraded')} ·{' '}
              {t('common.questionCount', { count: draft.questions.length })}
            </Txt>
            <Txt variant="heading">{draft.title.trim()}</Txt>
            {draft.summary.trim() ? <Txt className="text-muted">{draft.summary.trim()}</Txt> : null}
            <Txt variant="small" className="text-muted">
              {t('create.publishHint')}
            </Txt>
          </Card>
          {draft.questions.map((q, i) => (
            <Card key={q.key}>
              <Txt variant="heading">
                {i + 1}. {q.content.trim()}
              </Txt>
              {q.answers.map((a, j) => (
                <Txt key={j} className={q.correct === j ? 'font-body-bold text-jade' : 'text-muted'}>
                  {String.fromCharCode(65 + j)}. {a.trim()}
                  {q.correct === j ? '  ✓' : ''}
                </Txt>
              ))}
              <Button
                title={t('create.editQuestion', { number: i + 1 })}
                secondary
                disabled={busy}
                onPress={() => {
                  setActive(i);
                  setStep('questions');
                }}
              />
            </Card>
          ))}
          <Button
            title={t('create.publish')}
            loading={busy}
            onPress={() => {
              void publish();
            }}
          />
        </>
      )}
      <Modal
        visible={confirmation !== null}
        transparent
        animationType="fade"
        onRequestClose={() => setConfirmation(null)}
      >
        <View className="flex-1 items-center justify-center bg-black/40 p-6">
          <Card accessibilityViewIsModal className="w-full max-w-[480px]">
            <Txt variant="heading">{confirmation?.title}</Txt>
            <Txt className="text-muted">{confirmation?.message}</Txt>
            <Button title={t('create.stay')} onPress={() => setConfirmation(null)} />
            <Button
              title={t('common.confirm')}
              secondary
              onPress={() => {
                const action = confirmation?.run;
                setConfirmation(null);
                action?.();
              }}
            />
          </Card>
        </View>
      </Modal>
    </Screen>
  );
}
