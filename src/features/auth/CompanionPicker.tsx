import { useRef, useState } from 'react';
import { Pressable, View } from 'react-native';
import { Button, Mascot, Notice, Txt } from '@/components/ui';
import { COMPANION_NAMES, type CompanionId } from '@/services/companion';
import { useCompanion } from '@/store/companion';

export function CompanionPicker({ onDone }: { onDone?: () => void }) {
  const { companion, choose } = useCompanion();
  const [selected, setSelected] = useState<CompanionId | null>(companion);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const busy = useRef(false);
  async function confirm() {
    if (!selected || busy.current) return;
    busy.current = true;
    setSaving(true);
    setError('');
    try {
      await choose(selected);
      onDone?.();
    } catch {
      setError('Chưa lưu được bạn đồng hành. Hãy kiểm tra quyền lưu trữ và thử lại.');
    } finally {
      busy.current = false;
      setSaving(false);
    }
  }
  return (
    <View className="gap-4">
      <View className="flex-row gap-3" accessibilityRole="radiogroup" accessibilityLabel="Chọn bạn đồng hành">
        {(['ming', 'lan'] as const).map((id) => (
          <Pressable
            key={id}
            accessibilityRole="radio"
            accessibilityLabel={COMPANION_NAMES[id]}
            aria-checked={selected === id}
            accessibilityState={{ checked: selected === id, disabled: saving }}
            disabled={saving}
            onPress={() => setSelected(id)}
            className={
              'min-w-0 flex-1 items-center gap-3 rounded-lg border-2 px-2 py-5 ' +
              (selected === id ? 'border-primary bg-primary-soft' : 'border-border bg-surface')
            }
          >
            <Mascot character={id} happy={selected === id} size={112} />
            <Txt variant="heading">{COMPANION_NAMES[id]}</Txt>
            <Txt variant="label" className={selected === id ? 'text-primary' : 'text-muted'}>
              {selected === id ? '✓ Đã chọn' : 'Chọn bạn này'}
            </Txt>
          </Pressable>
        ))}
      </View>
      <View className="gap-2 rounded-lg bg-jade-soft p-5" accessibilityLiveRegion="polite">
        <Txt className="font-body-bold text-jade">
          {selected
            ? `Mình là ${COMPANION_NAMES[selected]}. Cùng học từng chút mỗi ngày nhé!`
            : 'Bạn muốn học cùng ai?'}
        </Txt>
        <Txt variant="small" className="text-muted">
          Cả hai đều đồng hành cùng bạn trong cùng các bài luyện. Bạn có thể đổi lại bất cứ lúc nào.
        </Txt>
      </View>
      {error ? <Notice message={error} /> : null}
      <Button
        title={selected ? `Đồng hành cùng ${COMPANION_NAMES[selected]}` : 'Chọn một bạn để tiếp tục'}
        disabled={!selected}
        loading={saving}
        onPress={() => {
          void confirm();
        }}
      />
    </View>
  );
}
