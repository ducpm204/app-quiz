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

export function validateQuiz(draft: QuizDraft): Record<string, string> {
  const errors: Record<string, string> = {};
  const length = (s: string) => [...s.trim()].length;
  if (!length(draft.title) || length(draft.title) > 75) errors.title = 'Nhập tiêu đề từ 1 đến 75 ký tự.';
  if (length(draft.summary) > 75 || new TextEncoder().encode(draft.summary.trim()).length > 255)
    errors.summary = 'Mô tả tối đa 75 ký tự và 255 byte UTF-8.';
  if (draft.level && !/^HSK[1-6]$/.test(draft.level)) errors.level = 'Chọn trình độ HSK 1–6.';
  if (draft.topic_id != null && (!Number.isSafeInteger(draft.topic_id) || draft.topic_id < 1))
    errors.topic_id = 'Chọn chủ đề hợp lệ.';
  if (draft.questions.length < 1 || draft.questions.length > 30)
    errors.questions = 'Quiz cần từ 1 đến 30 câu hỏi.';
  draft.questions.forEach((question, i) => {
    const prefix = `questions.${i}`;
    if (!length(question.content) || length(question.content) > 2000)
      errors[`${prefix}.content`] = `Câu ${i + 1}: nhập nội dung từ 1 đến 2.000 ký tự.`;
    if (question.answers.length < 2 || question.answers.length > 4)
      errors[`${prefix}.answers`] = `Câu ${i + 1}: cần 2–4 đáp án.`;
    question.answers.forEach((answer, j) => {
      if (!length(answer) || length(answer) > 500)
        errors[`${prefix}.answers.${j}.content`] = `Câu ${i + 1}, đáp án ${j + 1}: nhập từ 1 đến 500 ký tự.`;
      else if (question.answers.slice(0, j).some((previous) => previous.trim() === answer.trim()))
        errors[`${prefix}.answers.${j}.content`] = `Câu ${i + 1}: các đáp án cần có nội dung khác nhau.`;
    });
    if (
      question.correct === null ||
      !Number.isInteger(question.correct) ||
      question.correct < 0 ||
      question.correct >= question.answers.length
    )
      errors[`${prefix}.correct_answer_index`] = `Câu ${i + 1}: chọn một đáp án đúng.`;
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
