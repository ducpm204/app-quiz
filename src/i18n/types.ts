import type { en } from './locales/en/index.ts';

export type MessageKey = keyof typeof en;
export type Messages = Record<MessageKey, string>;
export type TranslateParams = Record<string, string | number>;
export type TFunction = (key: MessageKey, params?: TranslateParams) => string;
