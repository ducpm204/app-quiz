import { useT } from '@/store/settings';
import { useRef, useState } from 'react';
import { Pressable, View } from 'react-native';
import { Button, Mascot, Notice, Txt } from '@/components/ui';
import { COMPANION_NAMES, type CompanionId } from '@/services/companion';
import { useCompanion } from '@/store/companion';

export function CompanionPicker({ onDone }: { onDone?: () => void }) {
  const { t } = useT();
  const { companion, choose } = useCompanion();
  const [selected, setSelected] = useState<CompanionId | null>(companion);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(false);
  const busy = useRef(false);
  async function confirm() {
    if (!selected || busy.current) return;
    busy.current = true;
    setSaving(true);
    setError(false);
    try {
      await choose(selected);
      onDone?.();
    } catch {
      setError(true);
    } finally {
      busy.current = false;
      setSaving(false);
    }
  }
  return (
    <View className="gap-4">
      <View
        className="flex-row gap-3"
        accessibilityRole="radiogroup"
        accessibilityLabel={t('companion.choose')}
      >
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
              {selected === id ? t('companion.chosen') : t('companion.select')}
            </Txt>
          </Pressable>
        ))}
      </View>
      <View className="gap-2 rounded-lg bg-jade-soft p-5" accessibilityLiveRegion="polite">
        <Txt className="font-body-bold text-jade">
          {selected ? t('companion.intro', { name: COMPANION_NAMES[selected] }) : t('companion.question')}
        </Txt>
        <Txt variant="small" className="text-muted">
          {t('companion.either')}
        </Txt>
      </View>
      {error ? <Notice message={t('companion.saveFailed')} /> : null}
      <Button
        title={selected ? t('companion.with', { name: COMPANION_NAMES[selected] }) : t('companion.pickFirst')}
        disabled={!selected}
        loading={saving}
        onPress={() => {
          void confirm();
        }}
      />
    </View>
  );
}
