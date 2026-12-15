import type { DialogueLine } from '../../services/api/dialogue-types.ts';

export type PracticeMode = 'listen' | 'repeat' | 'roleplay';
export type LessonProgress = { index: number; completed: boolean; updatedAt: number; completedAt?: number };
export type DialogueProgress = Record<string, LessonProgress>;

export function latestUnfinishedLesson(progress: DialogueProgress) {
  return Object.entries(progress)
    .filter(([, lesson]) => !lesson.completed)
    .sort((a, b) => b[1].updatedAt - a[1].updatedAt)[0]?.[0];
}

export function parseProgress(value: string | null): DialogueProgress {
  try {
    const parsed: unknown = JSON.parse(value ?? '{}');
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
    return Object.fromEntries(
      Object.entries(parsed).filter(
        ([slug, item]) =>
          /^[a-z0-9-]+$/.test(slug) &&
          item &&
          typeof item === 'object' &&
          Number.isSafeInteger(item.index) &&
          item.index >= 0 &&
          typeof item.completed === 'boolean' &&
          (item.completedAt === undefined ||
            (typeof item.completedAt === 'number' &&
              Number.isFinite(item.completedAt) &&
              item.completedAt >= 0)) &&
          typeof item.updatedAt === 'number' &&
          Number.isFinite(item.updatedAt),
      ),
    );
  } catch {
    return {};
  }
}
export function shouldAutoAdvance(mode: PracticeMode, loop: boolean) {
  return mode !== 'repeat' && !loop;
}
export function isOwnTurn(mode: PracticeMode, speakerId: number | null, line?: DialogueLine) {
  return mode === 'roleplay' && speakerId !== null && line?.speaker_id === speakerId;
}
export function clampLine(index: number, count: number) {
  return Math.max(0, Math.min(Number.isSafeInteger(index) ? index : 0, Math.max(0, count - 1)));
}
