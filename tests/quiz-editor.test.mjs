import test from 'node:test';
import assert from 'node:assert/strict';
import { newQuestion, quizPayload, removeAnswer, validateQuiz } from '../src/features/quiz/editor.ts';

const valid = () => ({
  title: '  Chào hỏi  ',
  summary: '  你好  ',
  level: 'HSK1',
  questions: [
    { ...newQuestion(7), content: '  你好 nghĩa là gì? ', answers: [' Xin chào ', 'Cảm ơn'], correct: 0 },
  ],
});

test('duplicate choices are rejected after trimming while meaningful case differences are preserved', () => {
  const draft = valid();
  draft.questions[0].answers = [' 你好 ', '你好'];
  assert.ok(validateQuiz(draft)['questions.0.answers.1.content']);
  assert.throws(() => quizPayload(draft));
  draft.questions[0].answers = ['US', 'us'];
  assert.deepEqual(validateQuiz(draft), {});
});

test('creation payload trims content, keeps answer order and excludes editor keys', () => {
  assert.deepEqual(quizPayload(valid()), {
    title: 'Chào hỏi',
    summary: '你好',
    level: 'HSK1',
    questions: [
      {
        content: '你好 nghĩa là gì?',
        answers: [{ content: 'Xin chào' }, { content: 'Cảm ơn' }],
        correct_answer_index: 0,
      },
    ],
  });
  const draft = valid();
  draft.summary = ' ';
  draft.level = undefined;
  assert.equal('summary' in quizPayload(draft), false);
  assert.equal('level' in quizPayload(draft), false);
});

test('creation keeps the chosen topic and rejects invalid topic IDs', () => {
  const draft = { ...valid(), topic_id: 3 };
  assert.equal(quizPayload(draft).topic_id, 3);
  for (const topic_id of [0, -1, 1.5, '3']) {
    assert.ok(validateQuiz({ ...draft, topic_id }).topic_id);
    assert.throws(() => quizPayload({ ...draft, topic_id }));
  }
  assert.equal('topic_id' in quizPayload({ ...draft, topic_id: null }), false);
});
test('incomplete questions cannot be published and identify exact input', () => {
  const draft = valid();
  draft.questions.push(newQuestion(8));
  const errors = validateQuiz(draft);
  assert.ok(errors['questions.1.content']);
  assert.ok(errors['questions.1.answers.0.content']);
  assert.ok(errors['questions.1.correct_answer_index']);
  assert.throws(() => quizPayload(draft));
});
test('validation matches server limits including Unicode characters and bytes', () => {
  const draft = valid();
  draft.title = '𠀀'.repeat(75);
  draft.summary = '𠀀'.repeat(75);
  const errors = validateQuiz(draft);
  assert.equal(errors.title, undefined);
  assert.ok(errors.summary);
  draft.summary = '中'.repeat(75);
  assert.deepEqual(validateQuiz(draft), {});
  draft.questions[0].answers[0] = '中'.repeat(501);
  draft.questions[0].content = '中'.repeat(2001);
  draft.questions[0].correct = 3;
  const invalid = validateQuiz(draft);
  assert.ok(invalid['questions.0.answers.0.content']);
  assert.ok(invalid['questions.0.content']);
  assert.ok(invalid['questions.0.correct_answer_index']);
  draft.questions = Array.from({ length: 31 }, (_, i) => ({ ...valid().questions[0], key: i }));
  assert.ok(validateQuiz(draft).questions);
});
test('deleting an answer preserves the correct answer identity or requires a new choice', () => {
  const question = { key: 1, content: 'Question', answers: ['A', 'B', 'C', 'D'], correct: 2 };
  assert.deepEqual(removeAnswer(question, 0), { ...question, answers: ['B', 'C', 'D'], correct: 1 });
  assert.equal(removeAnswer(question, 2).correct, null);
  assert.equal(removeAnswer({ ...question, answers: ['A', 'B'], correct: 1 }, 0).answers.length, 2);
  assert.equal(question.answers.length, 4);
});
