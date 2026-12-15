export function exportKeys(userId: number) {
  return [
    'ghim_hsk_preferences',
    'quiz_zh_locale',
    'quiz_zh_companion',
    `quiz_zh_activity_${userId}`,
    `quiz_zh_dialogue_${userId}`,
  ];
}
