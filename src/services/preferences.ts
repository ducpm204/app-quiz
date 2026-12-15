export const PREFERENCES_KEY = 'ghim_hsk_preferences';
export const preferenceDefaults = {
  appearance: 'system' as 'system' | 'light' | 'dark',
  level: 1,
  studyMinutes: 10,
  reviewHours: 24,
  pinyin: 'always' as 'always' | 'demand' | 'hidden',
  toneColors: false,
  autoplay: false,
  speed: 1,
};
export type Preferences = typeof preferenceDefaults;
export function parsePreferences(raw: string | null): Preferences {
  let value;
  try {
    value = JSON.parse(raw ?? '{}');
  } catch {
    return { ...preferenceDefaults };
  }
  return {
    appearance: ['system', 'light', 'dark'].includes(value?.appearance) ? value.appearance : 'system',
    level: [1, 2, 3, 4, 5, 6].includes(value?.level) ? value.level : 1,
    studyMinutes: [5, 10, 15, 30].includes(value?.studyMinutes) ? value.studyMinutes : 10,
    reviewHours: [24, 48, 72].includes(value?.reviewHours) ? value.reviewHours : 24,
    pinyin: ['always', 'demand', 'hidden'].includes(value?.pinyin) ? value.pinyin : 'always',
    toneColors: typeof value?.toneColors === 'boolean' ? value.toneColors : false,
    autoplay: typeof value?.autoplay === 'boolean' ? value.autoplay : false,
    speed: [0.5, 0.75, 1, 1.25].includes(value?.speed) ? value.speed : 1,
  };
}
