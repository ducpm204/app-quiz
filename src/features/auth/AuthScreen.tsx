import { Link, router, useLocalSearchParams } from 'expo-router';
import { useRef, useState } from 'react';
import { Pressable, View } from 'react-native';
import { Brand, Button, Card, Field, Mascot, Notice, Screen, Txt } from '@/components/ui';
import { api, ApiError, type FieldErrors } from '@/services/api';
import { useSession } from '@/store/session';
import { validateAuth } from './validation';

export function AuthScreen({ mode }: { mode: 'login' | 'register' }) {
  const registering = mode === 'register';
  const params = useLocalSearchParams<{
    username?: string;
    registered?: string;
  }>();
  const { signIn } = useSession();
  const [username, setUsername] = useState(typeof params.username === 'string' ? params.username : '');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [hidden, setHidden] = useState(true);
  const [busy, setBusy] = useState(false);
  const submitting = useRef(false);
  const [error, setError] = useState('');
  const [fields, setFields] = useState<FieldErrors>({});

  async function submit() {
    if (submitting.current) return;
    const credentials = { user_name: username.trim(), password };
    const input = registering ? { ...credentials, email: email.trim() } : credentials;
    const validation = validateAuth(input, registering ? confirmation : undefined);
    setFields(validation);
    setError('');
    if (Object.keys(validation).length) return;
    submitting.current = true;
    setBusy(true);
    try {
      if (registering) {
        await api.register({ ...credentials, email: email.trim() });
        setPassword('');
        setConfirmation('');
        router.replace({
          pathname: '/login',
          params: { username: credentials.user_name, registered: '1' },
        });
      } else {
        await signIn(credentials);
        setPassword('');
      }
    } catch (caught) {
      if (caught instanceof ApiError) {
        setError(caught.status === 401 ? 'Tên đăng nhập hoặc mật khẩu chưa đúng.' : caught.message);
        setFields(caught.fields);
      } else setError('Không thể lưu phiên đăng nhập. Vui lòng kiểm tra bộ nhớ thiết bị và thử lại.');
    } finally {
      submitting.current = false;
      setBusy(false);
    }
  }

  return (
    <Screen>
      <Link
        href="/"
        accessibilityLabel="Về màn hình chào mừng"
        className="min-h-11 py-3 font-body-bold text-primary"
      >
        ← Quay lại
      </Link>
      <Brand />
      <View className="gap-2">
        <Txt variant="label" className="text-primary">
          {registering ? 'BẮT ĐẦU HỌC TIẾNG TRUNG' : 'RẤT VUI GẶP LẠI BẠN'}
        </Txt>
        <View className="flex-row items-center gap-3">
          <Txt variant="title" className="min-w-0 flex-1">
            {registering ? 'Chào bạn mới!' : 'Mình học tiếp nhé?'}
          </Txt>
          <Mascot happy={registering} size={72} />
        </View>
      </View>
      {!registering && params.registered === '1' ? (
        <Notice success message="Tài khoản đã được tạo. Đăng nhập để bắt đầu nhé!" />
      ) : null}
      {error ? <Notice message={error} /> : null}
      <Card>
        <Txt variant="heading">{registering ? 'Tạo tài khoản' : 'Đăng nhập'}</Txt>
        <Txt variant="small" className="text-muted">
          {registering ? 'Chỉ cần một chút thông tin để làm quen.' : 'Dùng tên đăng nhập bạn đã đăng ký.'}
        </Txt>
        <Button title="Tiếp tục với Google" secondary disabled onPress={() => {}} />
        <Txt variant="small" className="text-center text-muted">
          Sắp ra mắt. Hiện bạn có thể dùng tên đăng nhập và mật khẩu.
        </Txt>
        <View className="flex-row items-center gap-3">
          <View className="h-px flex-1 bg-border" />
          <Txt variant="small" className="text-muted">
            hoặc
          </Txt>
          <View className="h-px flex-1 bg-border" />
        </View>
        <Field
          label="Tên đăng nhập"
          placeholder="Ví dụ: quizlearner"
          value={username}
          onChangeText={setUsername}
          autoCapitalize="none"
          autoCorrect={false}
          maxLength={255}
          autoComplete="username"
          editable={!busy}
          error={fields.user_name}
        />
        {registering ? (
          <Field
            label="Email"
            placeholder="ban@example.com"
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete="email"
            maxLength={50}
            editable={!busy}
            error={fields.email}
          />
        ) : null}
        <Field
          label="Mật khẩu"
          placeholder="Ít nhất 6 ký tự"
          value={password}
          onChangeText={setPassword}
          secureTextEntry={hidden}
          autoComplete={registering ? 'new-password' : 'current-password'}
          autoCapitalize="none"
          autoCorrect={false}
          maxLength={255}
          editable={!busy}
          error={fields.password}
          returnKeyType={registering ? 'next' : 'go'}
          onSubmitEditing={
            registering
              ? undefined
              : () => {
                  void submit();
                }
          }
          suffix={
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={hidden ? 'Hiện mật khẩu' : 'Ẩn mật khẩu'}
              onPress={() => setHidden(!hidden)}
              className="min-h-12 min-w-14 items-center justify-center"
            >
              <Txt variant="label" className="text-primary">
                {hidden ? 'Hiện' : 'Ẩn'}
              </Txt>
            </Pressable>
          }
        />
        {registering ? (
          <Field
            label="Nhập lại mật khẩu"
            placeholder="Nhập lại mật khẩu của bạn"
            value={confirmation}
            onChangeText={setConfirmation}
            secureTextEntry={hidden}
            autoComplete="new-password"
            autoCapitalize="none"
            maxLength={255}
            editable={!busy}
            error={fields.confirmation}
            returnKeyType="go"
            onSubmitEditing={() => {
              void submit();
            }}
          />
        ) : null}
        <Button
          title={registering ? 'Tạo tài khoản  →' : 'Đăng nhập  →'}
          loading={busy}
          onPress={() => {
            void submit();
          }}
        />
      </Card>
      <View className="items-center gap-4">
        <Txt variant="small" className="text-muted">
          {registering ? 'Bạn đã có tài khoản?' : 'Chưa có tài khoản?'}
        </Txt>
        <Link href={registering ? '/login' : '/register'} replace asChild>
          <Pressable accessibilityRole="link" disabled={busy} className="min-h-11 justify-center">
            <Txt className="font-body-bold text-primary">
              {registering ? 'Đăng nhập ngay' : 'Tạo tài khoản miễn phí'}
            </Txt>
          </Pressable>
        </Link>
      </View>
    </Screen>
  );
}
