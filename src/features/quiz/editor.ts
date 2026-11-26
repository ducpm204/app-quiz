import { DEFAULT_LOCALE, translate, type TFunction } from '../../i18n/index.ts';
import type { CreateQuizInput, HskLevel } from '../../services/api/quiz-types.ts';

export type DraftQuestion = {
  key: number;
  content: string;
  answers: string[];
  correct: number | null;
};
export type QuizDraft = {
  title: string;
  summary: string;
  level: HskLevel | undefined;
  topic_id?: number | null;
  questions: DraftQuestion[];
};

export function newQuestion(key: number): DraftQuestion {
  return { key, content: '', answers: ['', ''], correct: null };
}

export function removeAnswer(question: DraftQuestion, index: number): DraftQuestion {
  if (question.answers.length <= 2 || index < 0 || index >= question.answers.length) return question;
  return {
    ...question,
    answers: question.answers.filter((_, i) => i !== index),
    correct:
      question.correct === index
        ? null
        : question.correct !== null && question.correct > index
          ? question.correct - 1
          : question.correct,
  };
}

export function validateQuiz(
  draft: QuizDraft,
  t: TFunction = (key, params) => translate(DEFAULT_LOCALE, key, params),
): Record<string, string> {
  const errors: Record<string, string> = {};
  const length = (s: string) => [...s.trim()].length;
  if (!length(draft.title) || length(draft.title) > 75) errors.title = t('create.titleLength');
  if (length(draft.summary) > 75 || new TextEncoder().encode(draft.summary.trim()).length > 255)
    errors.summary = t('create.summaryLength');
  if (draft.level && !/^HSK[1-6]$/.test(draft.level)) errors.level = t('create.invalidLevel');
  if (draft.topic_id != null && (!Number.isSafeInteger(draft.topic_id) || draft.topic_id < 1))
    errors.topic_id = t('create.invalidTopic');
  if (draft.questions.length < 1 || draft.questions.length > 30)
    errors.questions = t('create.invalidQuestions');
  draft.questions.forEach((question, i) => {
    const prefix = `questions.${i}`;
    if (!length(question.content) || length(question.content) > 2000)
      errors[`${prefix}.content`] = t('create.questionLength', { number: i + 1 });
    if (question.answers.length < 2 || question.answers.length > 4)
      errors[`${prefix}.answers`] = t('create.invalidAnswers', { number: i + 1 });
    question.answers.forEach((answer, j) => {
      if (!length(answer) || length(answer) > 500)
        errors[`${prefix}.answers.${j}.content`] = t('create.answerLength', { number: i + 1, answer: j + 1 });
      else if (question.answers.slice(0, j).some((previous) => previous.trim() === answer.trim()))
        errors[`${prefix}.answers.${j}.content`] = t('create.duplicateAnswers', { number: i + 1 });
    });
    if (
      question.correct === null ||
      !Number.isInteger(question.correct) ||
      question.correct < 0 ||
      question.correct >= question.answers.length
    )
      errors[`${prefix}.correct_answer_index`] = t('create.noCorrectAnswer', { number: i + 1 });
  });
  return errors;
}

export function quizPayload(draft: QuizDraft): CreateQuizInput {
  const errors = validateQuiz(draft);
  if (Object.keys(errors).length) throw new Error(Object.values(errors)[0]);
  return {
    title: draft.title.trim(),
    ...(draft.summary.trim() ? { summary: draft.summary.trim() } : {}),
    ...(draft.level ? { level: draft.level } : {}),
    ...(draft.topic_id != null ? { topic_id: draft.topic_id } : {}),
    questions: draft.questions.map((question) => ({
      content: question.content.trim(),
      answers: question.answers.map((content) => ({ content: content.trim() })),
      correct_answer_index: question.correct!,
    })),
  };
}
