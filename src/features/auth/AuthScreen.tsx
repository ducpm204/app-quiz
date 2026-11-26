import { useT } from '@/store/settings';
import { Link, router, useLocalSearchParams } from 'expo-router';
import { useRef, useState } from 'react';
import { Pressable, View } from 'react-native';
import { Brand, Button, Card, Field, Mascot, Notice, Screen, Txt } from '@/components/ui';
import { api, ApiError, type FieldErrors } from '@/services/api';
import { useSession } from '@/store/session';
import { validateAuth } from './validation';

export function AuthScreen({ mode }: { mode: 'login' | 'register' }) {
  const { t } = useT();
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
    const validation = validateAuth(input, registering ? confirmation : undefined, t);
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
        setError(caught.status === 401 ? t('auth.wrongCredentials') : caught.localizedMessage(t));
        setFields(caught.fields);
      } else setError(t('auth.sessionSaveFailed'));
    } finally {
      submitting.current = false;
      setBusy(false);
    }
  }

  return (
    <Screen>
      <Link
        href="/"
        accessibilityLabel={t('auth.backToWelcome')}
        className="min-h-11 py-3 font-body-bold text-primary"
      >
        {t('common.back')}
      </Link>
      <Brand />
      <View className="gap-2">
        <Txt variant="label" className="text-primary">
          {registering ? t('auth.startChinese') : t('auth.gladToSeeYou')}
        </Txt>
        <View className="flex-row items-center gap-3">
          <Txt variant="title" className="min-w-0 flex-1">
            {registering ? t('auth.newFriend') : t('auth.keepLearning')}
          </Txt>
          <Mascot happy={registering} size={72} />
        </View>
      </View>
      {!registering && params.registered === '1' ? <Notice success message={t('auth.registered')} /> : null}
      {error ? <Notice message={error} /> : null}
      <Card>
        <Txt variant="heading">{registering ? t('auth.signUp') : t('auth.signIn')}</Txt>
        <Txt variant="small" className="text-muted">
          {registering ? t('auth.registerHint') : t('auth.loginHint')}
        </Txt>
        <Button title={t('auth.google')} secondary disabled onPress={() => {}} />
        <Txt variant="small" className="text-center text-muted">
          {t('auth.googleSoon')}
        </Txt>
        <View className="flex-row items-center gap-3">
          <View className="h-px flex-1 bg-border" />
          <Txt variant="small" className="text-muted">
            {t('auth.or')}
          </Txt>
          <View className="h-px flex-1 bg-border" />
        </View>
        <Field
          label={t('common.username')}
          placeholder={t('auth.usernameExample')}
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
            label={t('common.email')}
            placeholder={t('auth.emailExample')}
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
          label={t('auth.password')}
          placeholder={t('auth.passwordHint')}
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
              accessibilityLabel={hidden ? t('auth.showPassword') : t('auth.hidePassword')}
              onPress={() => setHidden(!hidden)}
              className="min-h-12 min-w-14 items-center justify-center"
            >
              <Txt variant="label" className="text-primary">
                {hidden ? t('auth.show') : t('auth.hide')}
              </Txt>
            </Pressable>
          }
        />
        {registering ? (
          <Field
            label={t('auth.confirmPassword')}
            placeholder={t('auth.confirmPasswordHint')}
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
          title={`${t(registering ? 'auth.signUp' : 'auth.signIn')} →`}
          loading={busy}
          onPress={() => {
            void submit();
          }}
        />
      </Card>
      <View className="items-center gap-4">
        <Txt variant="small" className="text-muted">
          {registering ? t('auth.haveAccount') : t('auth.noAccount')}
        </Txt>
        <Link href={registering ? '/login' : '/register'} replace asChild>
          <Pressable accessibilityRole="link" disabled={busy} className="min-h-11 justify-center">
            <Txt className="font-body-bold text-primary">
              {registering ? t('auth.signInNow') : t('auth.signUpFree')}
            </Txt>
          </Pressable>
        </Link>
      </View>
    </Screen>
  );
}
