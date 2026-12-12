import { ApiError } from './errors.ts';
import type { DialogueLesson, DialogueSummary } from './dialogue-types.ts';

type Request = (path: string) => Promise<Record<string, unknown>>;
const object = (value: unknown): Record<string, unknown> =>
  value !== null && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
const integer = (v: unknown, min = 0): v is number => Number.isSafeInteger(v) && Number(v) >= min;
const nullable = (v: unknown) => v === null || typeof v === 'string';
const imageUrl = (value: unknown): string | null => {
  if (value == null) return null;
  if (typeof value !== 'string') invalid();
  try {
    const url = new URL(value);
    if ((url.protocol !== 'http:' && url.protocol !== 'https:') || url.username || url.password) invalid();
    return url.href;
  } catch {
    return invalid();
  }
};
function invalid(): never {
  throw ApiError.localized('api.invalidDialogue', 502);
}
function summary(value: unknown): DialogueSummary {
  const v = object(value),
    topic = v.topic === null ? null : object(v.topic);
  if (
    !integer(v.id, 1) ||
    typeof v.slug !== 'string' ||
    !/^[a-z0-9-]+$/.test(v.slug) ||
    typeof v.title !== 'string' ||
    !nullable(v.description) ||
    !integer(v.hsk_level, 1) ||
    typeof v.hsk_version !== 'string' ||
    !integer(v.lines_count) ||
    !integer(v.ready_lines_count) ||
    v.ready_lines_count > v.lines_count ||
    typeof v.preview !== 'boolean' ||
    !Array.isArray(v.learning_objectives) ||
    !v.learning_objectives.every((x) => typeof x === 'string') ||
    (topic !== null &&
      (!integer(topic.id, 1) || typeof topic.name !== 'string' || typeof topic.slug !== 'string'))
  )
    invalid();
  return {
    ...v,
    image_url: imageUrl(v.image_url),
    thumbnail_url: imageUrl(v.thumbnail_url),
  } as DialogueSummary;
}
function detail(value: unknown): DialogueLesson {
  const v = object(value),
    lesson = summary(v);
  if (!Array.isArray(v.speakers) || !Array.isArray(v.lines)) invalid();
  const speakers = v.speakers.map((item) => {
    const s = object(item);
    if (!integer(s.id, 1) || typeof s.code !== 'string' || typeof s.name !== 'string' || !nullable(s.role_vi))
      invalid();
    return s as DialogueLesson['speakers'][number];
  });
  const lines = v.lines.map((item) => {
    const l = object(item);
    if (
      !integer(l.id, 1) ||
      !integer(l.position, 1) ||
      !integer(l.speaker_id, 1) ||
      !speakers.some((s) => s.id === l.speaker_id) ||
      typeof l.text !== 'string' ||
      typeof l.pinyin !== 'string' ||
      typeof l.translation_vi !== 'string' ||
      !nullable(l.pronunciation_note_vi) ||
      !nullable(l.audio_url) ||
      (typeof l.audio_url === 'string' && !/^https?:\/\//.test(l.audio_url))
    )
      invalid();
    return l as DialogueLesson['lines'][number];
  });
  if (
    new Set(lines.map((l) => l.id)).size !== lines.length ||
    new Set(speakers.map((s) => s.id)).size !== speakers.length ||
    lines.some((l, i) => i > 0 && l.position <= lines[i - 1].position) ||
    lines.length !== lesson.lines_count
  )
    invalid();
  return { ...lesson, speakers, lines };
}
export function createDialogueApi(request: Request) {
  return {
    async list(level?: number, page = 1, topicId?: number) {
      const query = new URLSearchParams({ page: String(page) });
      if (level) query.set('hsk_level', String(level));
      if (topicId) query.set('topic_id', String(topicId));
      const body = await request(`/dialogues?${query}`),
        meta = object(body.meta),
        items = body.dialogues ?? body.data;
      if (!Array.isArray(items) || !integer(meta.current_page, 1) || !integer(meta.last_page, 1)) invalid();
      return { data: items.map(summary), page: meta.current_page, lastPage: meta.last_page };
    },
    async detail(slug: string) {
      if (!/^[a-z0-9-]+$/.test(slug)) throw ApiError.localized('api.invalidDialogue', 404);
      const body = await request(`/dialogues/${slug}`);
      return detail(body.dialogue ?? body.data);
    },
  };
}
