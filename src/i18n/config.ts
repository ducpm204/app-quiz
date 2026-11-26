export const LOCALES = ['vi', 'en', 'zh-CN'] as const;
export type Locale = (typeof LOCALES)[number];

export const DEFAULT_LOCALE: Locale = 'vi';
export const FALLBACK_LOCALE: Locale = 'en';

export const LOCALE_META = {
  vi: { nativeName: 'Tiếng Việt', tag: 'vi-VN' },
  en: { nativeName: 'English', tag: 'en-US' },
  'zh-CN': { nativeName: '简体中文', tag: 'zh-CN' },
} satisfies Record<Locale, { nativeName: string; tag: string }>;

export function isLocale(value: unknown): value is Locale {
  return typeof value === 'string' && (LOCALES as readonly string[]).includes(value);
}

export function localeTag(locale: Locale) {
  return LOCALE_META[locale].tag;
}

export function resolveLocale(saved: unknown, deviceLanguages: readonly string[] = []): Locale {
  if (isLocale(saved)) return saved;
  for (const tag of deviceLanguages) {
    const language = tag.toLowerCase().split(/[-_]/)[0];
    if (language === 'zh') return 'zh-CN';
    if (isLocale(language)) return language;
  }
  return DEFAULT_LOCALE;
}
