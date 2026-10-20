import type { Credentials, FieldErrors, Registration } from '../../services/api/client';

export function validateAuth(input: Credentials | Registration, confirmation?: string): FieldErrors {
  const fields: FieldErrors = {};
  const username = input.user_name.trim();
  if (!username || username.length > 255 || ('email' in input && username.length < 3)) {
    fields.user_name =
      'email' in input
        ? 'Tên đăng nhập cần từ 3 đến 255 ký tự.'
        : 'Vui lòng nhập tên đăng nhập, tối đa 255 ký tự.';
  }
  if (input.password.length < 6 || input.password.length > 255)
    fields.password = 'Mật khẩu cần từ 6 đến 255 ký tự.';
  if (
    'email' in input &&
    (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.email.trim()) || input.email.trim().length > 50)
  ) {
    fields.email = 'Nhập email hợp lệ, tối đa 50 ký tự.';
  }
  if (confirmation !== undefined && input.password !== confirmation)
    fields.confirmation = 'Mật khẩu nhập lại chưa khớp.';
  return fields;
}
