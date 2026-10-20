export const HSK_LEVELS = ['HSK1', 'HSK2', 'HSK3', 'HSK4', 'HSK5', 'HSK6'] as const;
export type HskLevel = (typeof HSK_LEVELS)[number];
export type QuizSummary = {
  id: number;
  title: string;
  summary: string | null;
  level: HskLevel | null;
  host: { id: number; user_name: string };
  questions_count: number;
  score: number;
};
export type QuizAnswer = { id: number; content: string };
export type QuizQuestion = { id: number; content: string; score: number; answers: QuizAnswer[] };
export type QuizDetail = QuizSummary & { questions: QuizQuestion[] };
export type Page<T> = { data: T[]; meta: { current_page: number; last_page: number; total: number } };
export type CreateQuizInput = {
  title: string;
  summary?: string;
  level?: HskLevel;
  questions: { content: string; answers: { content: string }[]; correct_answer_index: number }[];
};
export type TakeSummary = {
  id: number;
  quiz_id: number;
  status: string;
  score: number;
  started_at: string | null;
  finished_at: string | null;
  quiz: { id: number; title: string };
  total_questions: number;
  answered_count: number;
  correct_count: number;
  max_score: number;
};
export type TakeDetail = TakeSummary & {
  questions: (QuizQuestion & { selected_answer_id: number | null; correct_answer_id: number | null })[];
};
