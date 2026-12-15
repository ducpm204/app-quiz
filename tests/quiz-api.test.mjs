import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createQuizApi, parseQuiz, parseTake } from '../src/services/api/quiz.ts';
import { routeId } from '../src/features/quiz/route.ts';

const question = {
  id: 2,
  content: '你好 nghĩa là gì?',
  score: 1,
  answers: [
    { id: 3, content: 'Xin chào' },
    { id: 4, content: 'Tạm biệt' },
  ],
};
const quiz = {
  id: 1,
  title: 'Chào hỏi',
  summary: null,
  level: 'HSK1',
  host: { id: 7, user_name: 'student' },
  questions_count: 1,
  score: 1,
  questions: [question],
};
const take = {
  id: 9,
  quiz_id: 1,
  status: 'in_progress',
  score: 0,
  started_at: '2026-10-19T00:00:00Z',
  finished_at: null,
  quiz: { id: 1, title: 'Chào hỏi' },
  total_questions: 1,
  answered_count: 1,
  correct_count: 0,
  max_score: 1,
  questions: [{ ...question, selected_answer_id: 4, correct_answer_id: null }],
};
const meta = { current_page: 1, last_page: 1, total: 1 };

test('keyword-only quiz search requests the chosen page without curriculum filters', async () => {
  const api = createQuizApi(async (path) => {
    const query = new URL(path, 'https://example.test').searchParams;
    assert.deepEqual(Object.fromEntries(query), { q: '你好 & chào', page: '2' });
    return {
      data: [quiz, { ...quiz, id: 5, hsk_version: '2026' }],
      meta: { current_page: 2, last_page: 2, total: 12 },
    };
  });
  const result = await api.list({ q: '你好 & chào', page: 2 });
  assert.deepEqual(
    result.data.map(({ hsk_version }) => hsk_version),
    ['2.0', '2026'],
  );
  assert.equal(result.meta.current_page, 2);
});

test('common quizzes accept a null host while malformed or missing hosts are rejected', async () => {
  const common = { ...quiz, host: null };
  assert.equal(parseQuiz(common).host, null);
  const api = createQuizApi(async () => ({ data: [common], meta }));
  assert.equal((await api.list()).data[0].host, null);
  for (const host of [undefined, {}, [], 'system', { id: 0, user_name: 'system' }, { id: 1 }]) {
    assert.throws(
      () => parseQuiz({ ...quiz, host }),
      (error) => error.status === 502,
    );
  }
});

test('topic catalog is loaded from the API and malformed catalogs are rejected', async () => {
  const topic = { id: 2, name: 'Travel', slug: 'travel' };
  const api = createQuizApi(async (path) => {
    assert.equal(path, '/topics');
    return { topics: [topic], status_code: 200 };
  });
  assert.deepEqual(await api.topics(), [topic]);
  assert.deepEqual(await createQuizApi(async () => ({ data: [] })).topics(), []);
  for (const data of [null, {}, [null], [{ ...topic, id: 0 }], [{ ...topic, name: null }], [topic, topic]]) {
    await assert.rejects(createQuizApi(async () => ({ data })).topics(), (error) => error.status === 502);
  }
});

test('common quiz filter is sent to the server instead of filtering a single page locally', async () => {
  const api = createQuizApi(async (path) => {
    const query = new URL(path, 'https://example.test').searchParams;
    assert.equal(query.get('common'), '1');
    assert.equal(query.get('topic_id'), '2');
    assert.equal(query.has('mine'), false);
    return { data: [{ ...quiz, host: null }], meta };
  });
  assert.equal((await api.list({ common: true, topic_id: 2 })).data[0].host, null);
});

test('curriculum filters are encoded and 2026 supports the app introduction level', async () => {
  const api = createQuizApi(async (path) => {
    const query = new URL(path, 'https://example.test').searchParams;
    assert.equal(query.get('hsk_version'), '2026');
    assert.equal(query.get('level'), 'HSK0');
    return { data: [{ ...quiz, level: 'HSK0', hsk_version: '2026' }], meta };
  });
  const result = await api.list({ hsk_version: '2026', level: 'HSK0' });
  assert.equal(result.data[0].hsk_version, '2026');
  assert.equal(result.data[0].level, 'HSK0');
  assert.equal(parseQuiz(quiz).hsk_version, '2.0');
  for (const broken of [
    { ...quiz, hsk_version: '2030' },
    { ...quiz, level: 'HSK7-9' },
    { ...quiz, level: 'HSK7-9', hsk_version: '2.0' },
  ]) {
    assert.throws(
      () => parseQuiz(broken),
      (error) => error.status === 502,
    );
  }
});

test('library filters are encoded and creation uses the agreed authenticated API contract', async () => {
  const calls = [];
  const api = createQuizApi(async (...args) => {
    calls.push(args);
    return args[1] === 'POST' ? { quiz, status_code: 201 } : { quizzes: [quiz], meta, status_code: 200 };
  });
  const page = await api.list({ q: '  你好 & quiz  ', level: 'HSK1', mine: true, page: 2 });
  const query = new URL(calls[0][0], 'https://example.test').searchParams;
  assert.equal(query.get('q'), '你好 & quiz');
  assert.equal(query.get('mine'), '1');
  assert.equal(query.get('level'), 'HSK1');
  assert.equal(query.get('page'), '2');
  assert.equal(page.data[0].host.user_name, 'student');
  const input = {
    title: 'Chào hỏi',
    level: 'HSK1',
    questions: [
      {
        content: question.content,
        answers: question.answers.map(({ content }) => ({ content })),
        correct_answer_index: 0,
      },
    ],
  };
  assert.equal((await api.create(input)).id, 1);
  assert.deepEqual(calls[1], ['/quizzes', 'POST', input]);
});

test('playing and retrying uses server IDs, POST saves and PUT finishes', async () => {
  const calls = [];
  const api = createQuizApi(async (...args) => {
    calls.push(args);
    const path = args[0];
    if (path.endsWith('/finish'))
      return {
        take: {
          ...take,
          status: 'completed',
          finished_at: '2026-10-19T00:01:00Z',
          questions: [{ ...take.questions[0], correct_answer_id: 3 }],
        },
      };
    if (path.endsWith('/answers')) return { take_answer: { id: 1 }, status_code: 200 };
    return { take, status_code: 200 };
  });
  assert.equal(await api.start(1), 9);
  assert.equal((await api.take(9)).questions[0].selected_answer_id, 4);
  await api.answer(9, 2, 3);
  const completed = await api.finish(9);
  assert.equal(completed.questions[0].correct_answer_id, 3);
  assert.deepEqual(calls[2], ['/takes/9/answers', 'POST', { question_id: 2, answer_id: 3 }]);
  assert.deepEqual(calls[3], ['/takes/9/finish', 'PUT']);
  await assert.rejects(api.take(-1), (error) => error.status === 404);
  assert.equal(calls.length, 4);
});

test('quiz response rejects broken IDs, malformed choices, counts and unknown levels', () => {
  assert.equal(parseQuiz(quiz).questions[0].answers.length, 2);
  for (const broken of [
    null,
    {},
    { ...quiz, id: 0 },
    { ...quiz, level: 'HSK99' },
    { ...quiz, questions_count: 2 },
    { ...quiz, questions: [{ ...question, answers: [question.answers[0], question.answers[0]] }] },
  ]) {
    assert.throws(
      () => parseQuiz(broken),
      (error) => error.status === 502,
    );
  }
  assert.equal(
    'correct' in
      parseQuiz({
        ...quiz,
        questions: [{ ...question, answers: question.answers.map((a) => ({ ...a, correct: true })) }],
      }).questions[0].answers[0],
    false,
  );
});

test('attempt parser rejects leaked answer keys before finish and choices from another question', () => {
  assert.equal(parseTake(take).questions[0].correct_answer_id, null);
  for (const broken of [
    { ...take, quiz: { id: 2, title: 'other' } },
    { ...take, questions: [] },
    { ...take, questions: [{ ...take.questions[0], correct_answer_id: 3 }] },
    { ...take, questions: [{ ...take.questions[0], selected_answer_id: 999 }] },
  ]) {
    assert.throws(
      () => parseTake(broken),
      (error) => error.status === 502,
    );
  }
});

test('history validates pagination and parses only the signed-in users take summaries', async () => {
  const api = createQuizApi(async (path) => {
    assert.equal(path, '/takes?page=2');
    return { takes: [take], meta, status_code: 200 };
  });
  assert.equal((await api.history(2)).data[0].quiz.title, 'Chào hỏi');
  await assert.rejects(
    createQuizApi(async () => ({ data: [], meta: { current_page: 0 } })).history(),
    (error) => error.status === 502,
  );
});

test('route IDs reject missing, ambiguous, fractional and unsafe values', () => {
  for (const value of [undefined, '', '0', '-1', '1.5', '1e2', '9007199254740993', 'abc'])
    assert.equal(routeId(value), null);
  assert.equal(routeId('19'), 19);
  assert.equal(routeId(['19']), 19);
});

test('quiz API preserves nullable topics, validates their shape and forwards topic filters', async () => {
  const topic = { id: 7, name: 'Travel', slug: 'travel' };
  const api = createQuizApi(async (url) => {
    const query = new URL(url, 'http://test.local').searchParams;
    assert.equal(query.get('topic_id'), '7');
    return { data: [{ ...quiz, topic }], meta };
  });
  assert.deepEqual((await api.list({ topic_id: 7 })).data[0].topic, topic);
  assert.deepEqual(parseQuiz({ ...quiz, topic }).topic, topic);
  assert.equal(parseQuiz({ ...quiz, topic: null }).topic, null);
  assert.equal(parseQuiz(quiz).topic, null);
  for (const topic of [
    { id: 0, name: 'Travel', slug: 'travel' },
    { id: 1, name: 12, slug: 'travel' },
    [],
    'travel',
  ]) {
    assert.throws(
      () => parseQuiz({ ...quiz, topic }),
      (error) => error.status === 502,
    );
  }
  await assert.rejects(
    () => api.list({ topic_id: 0 }),
    (error) => error.status === 404,
  );
});
