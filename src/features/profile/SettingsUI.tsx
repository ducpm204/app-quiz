import { Modal, Pressable, ScrollView, Switch, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import type { PropsWithChildren, ReactNode } from 'react';
import { Txt, Button } from '@/components/ui';
import { Icon } from '@/features/dialogue/Icon';
import { useTheme } from '@/theme';
import { useT } from '@/store/settings';

export function SettingsShell({
  title,
  back = true,
  children,
}: PropsWithChildren<{ title: string; back?: boolean }>) {
  const { t } = useT();
  const { colors } = useTheme();
  return (
    <SafeAreaView
      edges={back ? ['top', 'left', 'right', 'bottom'] : ['top', 'left', 'right']}
      className="flex-1 bg-bg"
    >
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerClassName="pb-8">
        <View className="w-full max-w-[640px] self-center px-5">
          <View className="min-h-16 flex-row items-center gap-3 border-b border-border py-3">
            {back && (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t('account.back')}
                onPress={() => (router.canGoBack() ? router.back() : router.replace('/profile'))}
                className="min-h-12 min-w-12 items-center justify-center"
              >
                <Icon name="back" color={colors.ink} />
              </Pressable>
            )}
            <Txt variant="heading" className="min-w-0 flex-1">
              {title}
            </Txt>
          </View>
          {children}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
export function SettingsSection({ title, children }: PropsWithChildren<{ title: string }>) {
  return (
    <View className="mt-6">
      <Txt variant="label" className="mb-2 text-muted">
        {title}
      </Txt>
      <View className="border-t border-border">{children}</View>
    </View>
  );
}
export function SettingsRow({
  label,
  value,
  onPress,
  disabled,
  navigation = false,
  children,
}: PropsWithChildren<{
  label: string;
  value?: string;
  onPress?: () => void;
  disabled?: boolean;
  navigation?: boolean;
}>) {
  const { colors } = useTheme();
  const content = (
    <View className="min-h-14 flex-row flex-wrap items-center gap-x-3 gap-y-1 border-b border-border py-3">
      <Txt className="min-w-[110px] flex-1">{label}</Txt>
      {value && (
        <Txt variant="small" className="max-w-[60%] shrink text-right text-muted">
          {value}
        </Txt>
      )}
      {children}
      {onPress && navigation && <Icon name="chevron" color={colors.muted} size={17} />}
    </View>
  );
  return onPress ? (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={value ? `${label}, ${value}` : label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      className="active:opacity-70 disabled:opacity-50"
    >
      {content}
    </Pressable>
  ) : (
    content
  );
}
export function SettingsSwitch({
  label,
  value,
  disabled,
  change,
}: {
  label: string;
  value: boolean;
  disabled?: boolean;
  change(value: boolean): void;
}) {
  const { colors } = useTheme();
  return (
    <SettingsRow label={label}>
      <Switch
        accessibilityLabel={label}
        value={value}
        disabled={disabled}
        trackColor={{ true: colors.primary, false: colors.border }}
        onValueChange={change}
      />
    </SettingsRow>
  );
}
export function SettingsNote({ children }: { children: ReactNode }) {
  return (
    <Txt variant="small" className="py-3 text-muted">
      {children}
    </Txt>
  );
}
export function ConfirmAction({
  title,
  message,
  busy,
  cancel,
  confirm,
}: {
  title: string;
  message: string;
  busy: boolean;
  cancel(): void;
  confirm(): void;
}) {
  const { t } = useT();
  return (
    <Modal
      transparent
      animationType="fade"
      onRequestClose={() => {
        if (!busy) cancel();
      }}
    >
      <View className="flex-1 justify-center bg-black/40 p-5">
        <View
          accessibilityViewIsModal
          className="w-full max-w-[440px] gap-4 self-center rounded-base bg-surface p-5"
        >
          <Txt variant="heading">{title}</Txt>
          <Txt>{message}</Txt>
          <Button title={t('account.confirm')} loading={busy} onPress={confirm} />
          <Button title={t('account.cancel')} secondary disabled={busy} onPress={cancel} />
        </View>
      </View>
    </Modal>
  );
}
