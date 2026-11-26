import { DEFAULT_LOCALE, translate, type MessageKey, type TFunction } from '../../i18n/index.ts';

export type FieldErrors = Record<string, string>;
type ApiMessageKey = Extract<MessageKey, `api.${string}`>;

export class ApiError extends Error {
  readonly status: number;
  readonly fields: FieldErrors;
  private readonly messageKey?: ApiMessageKey;

  constructor(message: string, status = 0, fields: FieldErrors = {}, messageKey?: ApiMessageKey) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.fields = fields;
    this.messageKey = messageKey;
  }

  static localized(key: ApiMessageKey, status = 0, fields: FieldErrors = {}) {
    return new ApiError(translate(DEFAULT_LOCALE, key), status, fields, key);
  }

  localizedMessage(t: TFunction) {
    return this.messageKey ? t(this.messageKey) : this.message;
  }
}

export function apiErrorMessage(error: unknown, t: TFunction, fallback: MessageKey = 'api.requestFailed') {
  return error instanceof ApiError ? error.localizedMessage(t) : t(fallback);
}
