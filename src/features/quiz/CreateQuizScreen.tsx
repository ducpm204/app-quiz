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
      title: 'Rời trình tạo bài luyện?',
      message: 'Nội dung chưa tạo sẽ bị mất. Bạn có thể ở lại để hoàn tất.',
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
    const validation = validateQuiz(draft);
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
    const validation = validateQuiz(draft);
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
        setError(caught.message);
        setFields(caught.fields);
      } else setError('Không thể tạo bài luyện. Nội dung vẫn ở đây, hãy thử lại.');
    } finally {
      submitting.current = false;
    }
  }

  return (
    <Screen key={`${step}-${active}`}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Rời trình tạo bài luyện"
        disabled={busy}
        onPress={() => (router.canGoBack() ? router.back() : router.replace('/(tabs)/home'))}
        className="min-h-11 justify-center"
      >
        <Txt className="font-body-bold text-primary">← Quay lại</Txt>
      </Pressable>
      <Brand />
      <View className="gap-2">
        <Txt variant="label" className="text-primary">
          TỰ SOẠN BÀI LUYỆN TIẾNG TRUNG
        </Txt>
        <Txt variant="title">Tạo bài luyện của bạn</Txt>
        <Txt className="text-muted">
          Ưu tiên câu hỏi và đáp án bằng tiếng Trung; dùng tiếng Việt để hướng dẫn người học.
        </Txt>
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
              {i + 1}. {['Thông tin', 'Câu hỏi', 'Xem lại'][i]}
            </Txt>
          </Pressable>
        ))}
      </View>
      {error ? <Notice message={error} /> : null}
      {Object.keys(fields).length ? <Notice message={Object.values(fields).join('\n')} /> : null}
      {step === 'details' ? (
        <Card>
          <Txt variant="heading">Bắt đầu từ chủ đề</Txt>
          <TopicPicker
            value={draft.topic_id}
            emptyLabel="Chưa chọn chủ đề"
            disabled={busy}
            onChange={(topic_id) => {
              clearFeedback();
              setDraft((prev) => ({ ...prev, topic_id }));
            }}
          />
          <Field
            label="Tên bài luyện"
            placeholder="Ví dụ: Từ vựng giao tiếp HSK 1"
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
            label="Mô tả ngắn (không bắt buộc)"
            placeholder="Bạn muốn người học luyện điều gì?"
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
            Trình độ HSK 2.0
          </Txt>
          <View className="flex-row flex-wrap gap-2">
            {[undefined, ...HSK_LEVELS].map((level) => (
              <Pressable
                key={level ?? 'all'}
                accessibilityRole="radio"
                accessibilityLabel={level ?? 'Không phân cấp'}
                accessibilityState={{ checked: draft.level === level, disabled: busy }}
                aria-checked={draft.level === level}
                disabled={busy}
                onPress={() => {
                  clearFeedback();
                  setDraft((prev) => ({ ...prev, level }));
                }}
                className={
                  'min-h-11 justify-center rounded-pill border px-4 py-2 ' +
                  (draft.level === level ? 'border-jade bg-jade-soft' : 'border-border bg-surface')
                }
              >
                <Txt variant="label" className={draft.level === level ? 'text-jade' : 'text-muted'}>
                  {level ?? 'Không phân cấp'}
                </Txt>
              </Pressable>
            ))}
          </View>
          <Button
            title="Soạn câu hỏi →"
            disabled={busy}
            onPress={() => {
              const validation = validateQuiz(draft);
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
                accessibilityLabel={`Chỉnh sửa câu ${i + 1}`}
                accessibilityState={{ selected: active === i }}
                aria-pressed={active === i}
                disabled={busy}
                onPress={() => setActive(i)}
                className={
                  'min-h-11 min-w-11 items-center justify-center rounded-xl border ' +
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
                Câu {active + 1}/{draft.questions.length}
              </Txt>
              {draft.questions.length > 1 ? (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Xóa câu ${active + 1}`}
                  disabled={busy}
                  className="min-h-11 justify-center"
                  onPress={() =>
                    setConfirmation({
                      title: 'Xóa câu hỏi này?',
                      message: 'Nội dung và đáp án của câu hỏi này sẽ bị xóa.',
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
                    Xóa câu
                  </Txt>
                </Pressable>
              ) : null}
            </View>
            <Field
              label={`Nội dung câu ${active + 1}`}
              placeholder="Ví dụ: Chọn pinyin đúng của 学习."
              multiline
              value={question.content}
              maxLength={2000}
              editable={!busy}
              error={fields[`questions.${active}.content`]}
              onChangeText={(content) => updateQuestion({ content })}
            />
            <Txt variant="small" className="text-muted">
              Điền 2–4 đáp án bằng chữ Hán hoặc pinyin, rồi chọn một đáp án đúng.
            </Txt>
            <View accessibilityRole="radiogroup" accessibilityLabel="Chọn đáp án đúng" className="gap-4">
              {question.answers.map((answer, i) => (
                <View key={i} className="gap-1">
                  <Field
                    label={`Đáp án ${String.fromCharCode(65 + i)}`}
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
                      accessibilityLabel={`Đáp án ${String.fromCharCode(65 + i)} là đáp án đúng`}
                      accessibilityState={{ checked: question.correct === i }}
                      aria-checked={question.correct === i}
                      disabled={busy}
                      onPress={() => updateQuestion({ correct: i })}
                      className="min-h-11 flex-row items-center gap-2 py-2"
                    >
                      <Txt className={question.correct === i ? 'font-body-bold text-jade' : 'text-muted'}>
                        {question.correct === i ? '● Đáp án đúng' : '○ Chọn đáp án đúng'}
                      </Txt>
                    </Pressable>
                    {question.answers.length > 2 ? (
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel={`Xóa đáp án ${String.fromCharCode(65 + i)}`}
                        disabled={busy}
                        className="min-h-11 justify-center"
                        onPress={() =>
                          setConfirmation({
                            title: 'Xóa đáp án?',
                            message: 'Nếu xóa đáp án đúng, bạn cần chọn lại đáp án đúng.',
                            run: () => updateQuestion(removeAnswer(question, i)),
                          })
                        }
                      >
                        <Txt variant="label" className="text-danger">
                          Xóa
                        </Txt>
                      </Pressable>
                    ) : null}
                  </View>
                </View>
              ))}
            </View>
            {question.answers.length < 4 ? (
              <Button
                title="+ Thêm đáp án"
                secondary
                disabled={busy}
                onPress={() => updateQuestion({ answers: [...question.answers, ''] })}
              />
            ) : null}
          </Card>
          <Button
            title={`+ Thêm câu hỏi (${draft.questions.length}/30)`}
            secondary
            disabled={busy || draft.questions.length >= 30}
            onPress={() => {
              clearFeedback();
              const key = nextKey.current++;
              setDraft((prev) => ({ ...prev, questions: [...prev.questions, newQuestion(key)] }));
              setActive(draft.questions.length);
            }}
          />
          <Button title="Xem lại bài luyện →" disabled={busy} onPress={review} />
        </>
      ) : (
        <>
          <Card>
            <Txt variant="label" className="text-jade">
              {draft.level ?? 'MỌI TRÌNH ĐỘ'} · {draft.questions.length} CÂU HỎI
            </Txt>
            <Txt variant="heading">{draft.title.trim()}</Txt>
            {draft.summary.trim() ? <Txt className="text-muted">{draft.summary.trim()}</Txt> : null}
            <Txt variant="small" className="text-muted">
              Bài sau khi tạo sẽ xuất hiện trong thư viện để mọi người luyện tập. Mỗi câu có một đáp án đúng.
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
                title={`Sửa câu ${i + 1}`}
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
            title="Tạo bài luyện"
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
            <Button title="Ở lại chỉnh sửa" onPress={() => setConfirmation(null)} />
            <Button
              title="Xác nhận"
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
