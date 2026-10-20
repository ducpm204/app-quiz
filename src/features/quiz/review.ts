import type { TakeDetail } from '../../services/api/quiz-types.ts';

export type ReviewFilter = 'all' | 'correct' | 'incorrect' | 'unanswered';
type Question = TakeDetail['questions'][number];

export function questionOutcome(question: Question): Exclude<ReviewFilter, 'all'> {
  if (question.selected_answer_id === null) return 'unanswered';
  return question.selected_answer_id === question.correct_answer_id ? 'correct' : 'incorrect';
}

export function reviewQuestions(questions: Question[], filter: ReviewFilter) {
  return questions
    .map((question, index) => ({ question, number: index + 1 }))
    .filter(({ question }) => filter === 'all' || questionOutcome(question) === filter);
}
