import { Brand, Screen, Txt } from '@/components/ui';
import { CompanionPicker } from './CompanionPicker';

export default function CompanionScreen() {
  return (
    <Screen>
      <Brand />
      <Txt variant="label" className="text-jade">
        MỘT NGƯỜI BẠN, MỘT HÀNH TRÌNH
      </Txt>
      <Txt variant="title">Chọn bạn đồng hành của mình</Txt>
      <Txt className="text-muted">
        Ming và Lan đã sẵn sàng! Chọn người bạn sẽ chào đón, cổ vũ và cùng bạn luyện tiếng Trung.
      </Txt>
      <CompanionPicker />
      <Txt variant="small" className="text-center text-muted">
        Lựa chọn được lưu trên thiết bị này. Đổi bạn đồng hành trong Hồ sơ.
      </Txt>
    </Screen>
  );
}
