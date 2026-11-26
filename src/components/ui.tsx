import { useT } from '@/store/settings';
import { Image } from 'expo-image';
import { twMerge } from 'tailwind-merge';
import type { PropsWithChildren } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
  type TextInputProps,
  type TextProps,
  type ViewProps,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useTheme } from '@/theme';
import { useCompanion } from '@/store/companion';
import { COMPANION_NAMES, type CompanionId } from '@/services/companion';

const textVariants = {
  body: 'font-body text-[15px] leading-6',
  small: 'font-body text-[13px] leading-[21px]',
  label: 'font-body-bold text-xs leading-[18px]',
  title: 'font-display text-[34px] leading-[46px] tracking-[-1px]',
  heading: 'font-display text-[21px] leading-[30px] tracking-[-0.5px]',
};

export function Txt({
  variant = 'body',
  className,
  style,
  ...props
}: TextProps & { variant?: keyof typeof textVariants }) {
  return (
    <Text
      accessibilityRole={variant === 'title' || variant === 'heading' ? 'header' : undefined}
      {...props}
      className={twMerge('text-ink', textVariants[variant], className)}
      style={style}
    />
  );
}

export function Screen({ children }: PropsWithChildren) {
  return (
    <SafeAreaView className="flex-1 bg-bg">
      <KeyboardAvoidingView className="flex-1" behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerClassName="flex-grow p-6 pb-10">
          <View className="w-full max-w-[560px] gap-6 self-center">{children}</View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

export function Card({ style, className, ...props }: ViewProps) {
  return (
    <View
      {...props}
      className={twMerge('gap-4 rounded-lg border border-border bg-surface p-6', className)}
      style={style}
    />
  );
}

export function Brand() {
  const { t } = useT();
  return (
    <View className="flex-row items-center gap-2.5">
      <Image
        source={require('@/assets/images/icon.png')}
        style={{ width: 38, height: 38, borderRadius: 12 }}
        accessible={false}
      />
      <Txt variant="heading">
        Quiz<Text className="text-primary"> ZH</Text>
      </Txt>
      <View className="ml-auto rounded-pill bg-jade-soft px-2.5 py-[5px]">
        <Txt variant="label" className="text-jade">
          {t('common.learnChinese')}
        </Txt>
      </View>
    </View>
  );
}

const MASCOTS = {
  ming: {
    normal: require('@/assets/brand/ming-wink.png'),
    happy: require('@/assets/brand/ming-happy.png'),
    thinking: require('@/assets/brand/ming-thinking.png'),
  },
  lan: {
    normal: require('@/assets/brand/lan-wink.png'),
    happy: require('@/assets/brand/lan-happy.png'),
    thinking: require('@/assets/brand/lan-thinking.png'),
  },
};

export function Mascot({
  happy = false,
  size = 160,
  character,
  thinking = false,
}: {
  happy?: boolean;
  size?: number;
  character?: CompanionId;
  thinking?: boolean;
}) {
  const { companion } = useCompanion();
  const selected = character ?? companion ?? 'ming';
  return (
    <Image
      source={MASCOTS[selected][thinking ? 'thinking' : happy ? 'happy' : 'normal']}
      style={{ width: size, height: size }}
      contentFit="contain"
      accessible
      accessibilityLabel={COMPANION_NAMES[selected]}
    />
  );
}

export function Button({
  title,
  onPress,
  loading = false,
  disabled = false,
  secondary = false,
}: {
  title: string;
  onPress: () => void;
  loading?: boolean;
  disabled?: boolean;
  secondary?: boolean;
}) {
  const { colors } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={title}
      accessibilityState={{ disabled: disabled || loading, busy: loading }}
      aria-busy={loading}
      disabled={disabled || loading}
      onPress={onPress}
      className={
        'min-h-14 items-center justify-center rounded-[18px] border px-5 py-3.5 active:opacity-80 disabled:opacity-60 ' +
        (secondary ? 'border-border bg-surface' : 'border-primary bg-primary')
      }
    >
      {loading ? (
        <ActivityIndicator color={secondary ? colors.ink : colors.onPrimary} />
      ) : (
        <Txt className={secondary ? 'font-body-bold text-ink' : 'font-body-bold text-on-primary'}>
          {title}
        </Txt>
      )}
    </Pressable>
  );
}

export function Field({
  label,
  error,
  suffix,
  style,
  ...props
}: TextInputProps & {
  label: string;
  error?: string;
  suffix?: React.ReactNode;
}) {
  const { colors } = useTheme();
  return (
    <View className="gap-2">
      <Txt variant="label" className="text-muted">
        {label}
      </Txt>
      <View
        className={
          'min-h-14 flex-row items-center rounded-base border bg-surface ' +
          (error ? 'border-danger' : 'border-border')
        }
      >
        <TextInput
          {...props}
          accessibilityLabel={label}
          placeholderTextColor={colors.muted}
          className="min-w-0 flex-1 px-4 py-3.5 font-body text-base text-ink"
          style={style}
        />
        {suffix}
      </View>
      {error ? (
        <Txt variant="small" accessibilityRole="alert" className="text-danger">
          {error}
        </Txt>
      ) : null}
    </View>
  );
}

export function Notice({ message, success = false }: { message: string; success?: boolean }) {
  return (
    <View
      accessibilityRole="alert"
      className={'rounded-base p-4 ' + (success ? 'bg-jade-soft' : 'bg-primary-soft')}
    >
      <Txt variant="small" className={success ? 'text-jade' : 'text-danger'}>
        {message}
      </Txt>
    </View>
  );
}
