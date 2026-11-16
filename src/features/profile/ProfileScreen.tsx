import { useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { Brand, Button, Card, Mascot, Notice, Screen, Txt } from '@/components/ui';
import { ApiError } from '@/services/api';
import { useSession } from '@/store/session';
import { useTheme } from '@/theme';
import { CompanionPicker } from '@/features/auth/CompanionPicker';

export default function ProfileScreen() {
  const { user, refreshProfile, signOut } = useSession();
  const { colors } = useTheme();
  const [loading, setLoading] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [error, setError] = useState('');
  const active = useRef(true);
  const reload = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      await refreshProfile();
    } catch (caught) {
      if (active.current)
        setError(caught instanceof ApiError ? caught.message : 'Chưa thể tải hồ sơ. Vui lòng thử lại.');
    } finally {
      if (active.current) setLoading(false);
    }
  }, [refreshProfile]);
  useFocusEffect(
    useCallback(() => {
      active.current = true;
      void reload();
      return () => {
        active.current = false;
      };
    }, [reload]),
  );

  async function logout() {
    setLeaving(true);
    try {
      await signOut();
    } catch {
      if (active.current) setError('Chưa thể xóa phiên đã lưu trên thiết bị. Vui lòng thử đăng xuất lại.');
    } finally {
      if (active.current) setLeaving(false);
    }
  }

  return (
    <Screen>
      <Brand />
      <Txt variant="title">Tài khoản của mình</Txt>
      <Card className="items-center gap-2.5">
        <Mascot happy size={124} />
        <Txt variant="heading">{user?.first_name || user?.user_name}</Txt>
        <View className="rounded-md bg-jade-soft px-3.5 py-[7px]">
          <Txt variant="label" className="text-jade">
            CHÀO MỪNG BẠN TRỞ LẠI
          </Txt>
        </View>
        <Txt variant="small" className="text-muted">
          {user?.email || 'Chưa có email'}
        </Txt>
      </Card>
      <Card>
        <Txt variant="heading">Bạn đồng hành của mình</Txt>
        <CompanionPicker />
      </Card>
      {error ? <Notice message={error} /> : null}
      <View className="flex-row items-center justify-between gap-3">
        <Txt variant="heading">Thông tin cá nhân</Txt>
        {loading ? (
          <ActivityIndicator color={colors.primary} accessibilityLabel="Đang cập nhật hồ sơ" />
        ) : null}
      </View>
      <Card>
        <ProfileRow label="Tên đăng nhập" value={user?.user_name} />
        <ProfileRow label="Họ và tên" value={[user?.first_name, user?.last_name].filter(Boolean).join(' ')} />
        <ProfileRow label="Email" value={user?.email} />
        <ProfileRow label="Số điện thoại" value={user?.mobile} />
        <ProfileRow
          label="Ngày tham gia"
          value={user?.created_at}
        />
      </Card>
      <Button
        title="Cập nhật hồ sơ từ máy chủ"
        secondary
        loading={loading}
        disabled={leaving}
        onPress={() => {
          void reload();
        }}
      />
      <Button
        title="Đăng xuất"
        loading={leaving}
        disabled={loading}
        onPress={() => {
          void logout();
        }}
      />
      <Txt variant="small" className="text-center text-muted">
        Hẹn gặp lại bạn trong buổi học tiếng Trung tiếp theo!
      </Txt>
    </Screen>
  );
}

function ProfileRow({ label, value }: { label: string; value?: string | null }) {
  return (
    <View className="gap-1">
      <Txt variant="small" className="text-muted">
        {label}
      </Txt>
      <Txt selectable className="font-body-bold">
        {value || 'Chưa cập nhật'}
      </Txt>
    </View>
  );
}
