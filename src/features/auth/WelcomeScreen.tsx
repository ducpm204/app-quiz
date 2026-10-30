import { router } from 'expo-router';
import { View } from 'react-native';
import { Brand, Button, Card, Mascot, Screen, Txt } from '@/components/ui';

export default function WelcomeScreen() {
  return (
    <Screen>
      <Brand />
      <View className="items-center gap-2 rounded-xl bg-primary-soft p-6">
        <View className="rounded-md bg-surface px-3.5 py-[7px]">
          <Txt variant="label" className="text-primary">
            CHÀO BẠN ĐẾN VỚI QUIZ ZH
          </Txt>
        </View>
        <Mascot happy size={210} />
        <Txt className="text-center font-body-bold text-[23px] leading-[34px] text-primary">
          Cùng học tiếng Trung mỗi ngày
        </Txt>
        <Txt variant="small" className="text-muted">
          Thử vài câu để ôn lại từ vựng.
        </Txt>
      </View>
      <View className="gap-5">
        <Txt variant="title">Một khởi đầu nhỏ.{'\n'}Một bước tiến mới.</Txt>
        <Txt className="text-muted">
          Luyện chữ Hán và phiên âm pinyin theo HSK 1–6, với hướng dẫn bằng tiếng Việt.
        </Txt>
      </View>
      <Card className="flex-row items-center p-[18px]">
        <Txt className="text-2xl text-jade">好</Txt>
        <View className="flex-1">
          <Txt>Bắt đầu với tài khoản của bạn</Txt>
          <Txt variant="small" className="text-muted">
            Một nơi riêng cho hành trình học tập.
          </Txt>
        </View>
      </Card>
      <View className="gap-3">
        <Button title="Tạo tài khoản miễn phí  →" onPress={() => router.push('/register')} />
        <Button title="Mình đã có tài khoản" secondary onPress={() => router.push('/login')} />
      </View>
      <Txt variant="small" className="text-center text-[10px] tracking-[0.5px] text-muted">
        QUIZ ZH · LUYỆN TỪ VỰNG VÀ PINYIN
      </Txt>
    </Screen>
  );
}
