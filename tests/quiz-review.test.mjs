import assert from 'node:assert/strict';
import { test } from 'node:test';
import { questionOutcome, reviewQuestions } from '../src/features/quiz/review.ts';

test('review filters retain original question numbers and distinguish skipped from incorrect answers', () => {
  const questions = [
    { id: 1, selected_answer_id: 3, correct_answer_id: 3 },
    { id: 2, selected_answer_id: 6, correct_answer_id: 5 },
    { id: 3, selected_answer_id: null, correct_answer_id: 7 },
  ];
  assert.deepEqual(questions.map(questionOutcome), ['correct', 'incorrect', 'unanswered']);
  assert.equal(reviewQuestions(questions, 'all').length, 3);
  assert.deepEqual(
    reviewQuestions(questions, 'incorrect').map((q) => q.number),
    [2],
  );
  assert.deepEqual(
    reviewQuestions(questions, 'unanswered').map((q) => q.question.id),
    [3],
  );
  assert.equal(reviewQuestions([], 'correct').length, 0);
  assert.equal(questions[1].selected_answer_id, 6);
});
