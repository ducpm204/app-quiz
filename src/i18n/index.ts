import { FALLBACK_LOCALE, type Locale } from './config.ts';
import { en } from './locales/en/index.ts';
import { vi } from './locales/vi/index.ts';
import { zhCN } from './locales/zh-CN/index.ts';
import type { MessageKey, Messages, TranslateParams } from './types.ts';

export * from './config.ts';
export * from './types.ts';

export const MESSAGES: Record<Locale, Messages> = { vi, en, 'zh-CN': zhCN };

export function translate(locale: Locale, key: MessageKey, params?: TranslateParams) {
  const template = MESSAGES[locale]?.[key] || MESSAGES[FALLBACK_LOCALE][key] || key;
  if (!params) return template;
  return template.replace(/\{(\w+)\}/g, (match, name: string) =>
    Object.hasOwn(params, name) ? String(params[name]) : match,
  );
}
