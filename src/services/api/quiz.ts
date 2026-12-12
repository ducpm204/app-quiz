import { ApiError } from './errors.ts';
import {
  HSK_2026_LEVELS,
  type CreateQuizInput,
  type HskLevel,
  type HskVersion,
  type Page,
  type QuizDetail,
  type QuizSummary,
  type QuizTopic,
  type TakeDetail,
  type TakeSummary,
} from './quiz-types.ts';

type Request = (
  path: string,
  method?: 'GET' | 'POST' | 'PUT',
  body?: unknown,
) => Promise<Record<string, unknown>>;
const object = (v: unknown): Record<string, unknown> =>
  v !== null && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, unknown>) : {};
const integer = (v: unknown, min = 0): v is number => Number.isSafeInteger(v) && Number(v) >= min;
const textOrNull = (v: unknown) => v === null || typeof v === 'string';
function invalid(): never {
  throw ApiError.localized('api.invalidQuiz', 502);
}
function id(value: number) {
  if (!integer(value, 1)) throw ApiError.localized('api.quizMissing', 404);
  return value;
}
function quiz(value: unknown): QuizSummary {
  const v = object(value),
    host = v.host === null ? null : object(v.host),
    topic = v.topic == null ? null : object(v.topic);
  if (
    !integer(v.id, 1) ||
    typeof v.title !== 'string' ||
    !textOrNull(v.summary) ||
    (host !== null && (!integer(host.id, 1) || typeof host.user_name !== 'string')) ||
    (topic !== null &&
      (!integer(topic.id, 1) || typeof topic.name !== 'string' || typeof topic.slug !== 'string')) ||
    !integer(v.questions_count, 1) ||
    !integer(v.score) ||
    (v.level !== null && !HSK_2026_LEVELS.includes(v.level as HskLevel)) ||
    (v.hsk_version !== undefined && v.hsk_version !== '2.0' && v.hsk_version !== '2026')
  )
    invalid();
  return {
    id: v.id,
    title: v.title,
    summary: v.summary,
    host,
    topic: topic === null ? null : { id: topic.id, name: topic.name, slug: topic.slug },
    questions_count: v.questions_count,
    score: v.score,
    level: v.level,
    hsk_version: v.hsk_version ?? '2.0',
  } as QuizSummary;
}
function questions(value: unknown) {
  if (!Array.isArray(value) || !value.length) invalid();
  return value.map((item) => {
    const q = object(item);
    if (
      !integer(q.id, 1) ||
      typeof q.content !== 'string' ||
      !integer(q.score) ||
      !Array.isArray(q.answers) ||
      q.answers.length < 2
    )
      invalid();
    const answers = q.answers.map((item: unknown) => {
      const a = object(item);
      if (!integer(a.id, 1) || typeof a.content !== 'string') invalid();
      return { id: a.id, content: a.content };
    });
    if (new Set(answers.map((a) => a.id)).size !== answers.length) invalid();
    return { id: q.id, content: q.content, score: q.score, answers };
  });
}
export function parseQuiz(value: unknown): QuizDetail {
  const v = object(value),
    summary = quiz(v),
    items = questions(v.questions);
  if (items.length !== summary.questions_count || new Set(items.map((q) => q.id)).size !== items.length)
    invalid();
  return { ...summary, questions: items };
}
function take(value: unknown): TakeSummary {
  const v = object(value),
    q = object(v.quiz);
  if (
    !integer(v.id, 1) ||
    !integer(v.quiz_id, 1) ||
    typeof v.status !== 'string' ||
    !integer(v.score) ||
    !textOrNull(v.started_at) ||
    !textOrNull(v.finished_at) ||
    !integer(q.id, 1) ||
    q.id !== v.quiz_id ||
    typeof q.title !== 'string' ||
    !integer(v.total_questions, 1) ||
    !integer(v.answered_count) ||
    !integer(v.correct_count) ||
    !integer(v.max_score)
  )
    invalid();
  return {
    id: v.id,
    quiz_id: v.quiz_id,
    status: v.status,
    score: v.score,
    started_at: v.started_at,
    finished_at: v.finished_at,
    quiz: { id: q.id, title: q.title },
    total_questions: v.total_questions,
    answered_count: v.answered_count,
    correct_count: v.correct_count,
    max_score: v.max_score,
  } as TakeSummary;
}
export function parseTake(value: unknown): TakeDetail {
  const v = object(value),
    summary = take(v),
    items = questions(v.questions);
  if (items.length !== summary.total_questions) invalid();
  const review = items.map((q, i) => {
    const raw = object((v.questions as unknown[])[i]);
    const selected = raw.selected_answer_id,
      correct = raw.correct_answer_id;
    for (const key of [selected, correct]) {
      if (key !== null && !q.answers.some((a) => a.id === key)) invalid();
    }
    if (!summary.finished_at && correct !== null) invalid();
    return {
      ...q,
      selected_answer_id: selected as number | null,
      correct_answer_id: correct as number | null,
    };
  });
  return { ...summary, questions: review };
}
function page<T>(
  value: Record<string, unknown>,
  key: 'quizzes' | 'takes',
  parse: (v: unknown) => T,
): Page<T> {
  const items = value[key] ?? value.data;
  const meta = object(value.meta);
  if (
    !Array.isArray(items) ||
    !integer(meta.current_page, 1) ||
    !integer(meta.last_page, 1) ||
    !integer(meta.total)
  )
    invalid();
  return {
    data: items.map(parse),
    meta: { current_page: meta.current_page, last_page: meta.last_page, total: meta.total },
  };
}

export function createQuizApi(request: Request) {
  return {
    async topics(): Promise<QuizTopic[]> {
      const body = await request('/topics');
      const data = body.topics ?? body.data;
      if (!Array.isArray(data)) invalid();
      const topics = data.map((item) => {
        const topic = object(item);
        if (!integer(topic.id, 1) || typeof topic.name !== 'string' || typeof topic.slug !== 'string')
          invalid();
        return { id: topic.id, name: topic.name, slug: topic.slug } as QuizTopic;
      });
      if (new Set(topics.map((topic) => topic.id)).size !== topics.length) invalid();
      return topics;
    },
    async list(
      filters: {
        q?: string;
        level?: HskLevel;
        hsk_version?: HskVersion;
        topic_id?: number;
        mine?: boolean;
        common?: boolean;
        page?: number;
      } = {},
    ) {
      const query = new URLSearchParams();
      if (filters.q?.trim()) query.set('q', filters.q.trim());
      if (filters.level) query.set('level', filters.level);
      if (filters.hsk_version) query.set('hsk_version', filters.hsk_version);
      if (filters.topic_id !== undefined) query.set('topic_id', String(id(filters.topic_id)));
      if (filters.mine) query.set('mine', '1');
      if (filters.common) query.set('common', '1');
      query.set('page', String(filters.page ?? 1));
      return page(await request(`/quizzes?${query}`), 'quizzes', quiz);
    },
    async detail(quizId: number) {
      const body = await request(`/quizzes/${id(quizId)}`);
      return parseQuiz(body.quiz ?? body.data);
    },
    async create(input: CreateQuizInput) {
      const body = await request('/quizzes', 'POST', input);
      return parseQuiz(body.quiz ?? body.data);
    },
    async start(quizId: number) {
      const body = await request(`/quizzes/${id(quizId)}/takes`, 'POST');
      const v = object(body.take ?? body.data);
      if (!integer(v.id, 1)) invalid();
      return v.id;
    },
    async take(takeId: number) {
      const body = await request(`/takes/${id(takeId)}`);
      return parseTake(body.take ?? body.data);
    },
    async answer(takeId: number, questionId: number, answerId: number) {
      await request(`/takes/${id(takeId)}/answers`, 'POST', {
        question_id: id(questionId),
        answer_id: id(answerId),
      });
    },
    async finish(takeId: number) {
      const body = await request(`/takes/${id(takeId)}/finish`, 'PUT');
      return parseTake(body.take ?? body.data);
    },
    async history(pageNumber = 1) {
      return page(await request(`/takes?page=${pageNumber}`), 'takes', take);
    },
  };
}
