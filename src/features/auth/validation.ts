import { DEFAULT_LOCALE, translate, type TFunction } from '../../i18n/index.ts';
import type { Credentials, FieldErrors, Registration } from '../../services/api/client';

export function validateAuth(
  input: Credentials | Registration,
  confirmation?: string,
  t: TFunction = (key, params) => translate(DEFAULT_LOCALE, key, params),
): FieldErrors {
  const fields: FieldErrors = {};
  const username = input.user_name.trim();
  if (!username || username.length > 255 || ('email' in input && username.length < 3)) {
    fields.user_name = t('email' in input ? 'auth.usernameLength' : 'auth.usernameRequired');
  }
  if (input.password.length < 6 || input.password.length > 255) fields.password = t('auth.passwordLength');
  if (
    'email' in input &&
    (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.email.trim()) || input.email.trim().length > 50)
  ) {
    fields.email = t('auth.emailInvalid');
  }
  if (confirmation !== undefined && input.password !== confirmation)
    fields.confirmation = t('auth.passwordMismatch');
  return fields;
}
