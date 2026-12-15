export function toneOf(syllable: string) {
  if (/[āēīōūǖ]/i.test(syllable) || /1$/.test(syllable)) return 1;
  if (/[áéíóúǘ]/i.test(syllable) || /2$/.test(syllable)) return 2;
  if (/[ǎěǐǒǔǚ]/i.test(syllable) || /3$/.test(syllable)) return 3;
  if (/[àèìòùǜ]/i.test(syllable) || /4$/.test(syllable)) return 4;
  return 0;
}
export function characterTones(text: string, pinyin: string) {
  // shortcut: color only one-syllable-per-character lines, use aligned API annotations for other text.
  const syllables = pinyin.match(/[\p{Script=Latin}]+[1-5]?/gu) ?? [];
  const characters = [...text];
  const count = characters.filter((char) => /\p{Script=Han}/u.test(char)).length;
  let index = 0;
  return characters.map((char) => ({
    char,
    tone: count === syllables.length && /\p{Script=Han}/u.test(char) ? toneOf(syllables[index++]) : 0,
  }));
}
