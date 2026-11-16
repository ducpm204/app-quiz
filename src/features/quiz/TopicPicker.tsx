import { Pressable, ScrollView, View } from 'react-native';
import { Button, Txt } from '@/components/ui';
import { useTopics } from './hooks';

export default function TopicPicker({
  value,
  onChange,
  disabled = false,
  emptyLabel = 'Tất cả chủ đề',
}: {
  value?: number | null;
  onChange: (topicId: number | undefined) => void;
  disabled?: boolean;
  emptyLabel?: string;
}) {
  const topics = useTopics();
  return (
    <View className="gap-2">
      <Txt variant="label" className="text-muted">
        Chủ đề
      </Txt>
      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        <View className="flex-row gap-2">
          {[{ id: undefined, name: emptyLabel }, ...(topics.data ?? [])].map((topic) => {
            const selected = (value ?? undefined) === topic.id;
            return (
              <Pressable
                key={topic.id ?? 'all'}
                accessibilityRole="button"
                accessibilityState={{ selected, disabled }}
                aria-pressed={selected}
                disabled={disabled}
                onPress={() => onChange(topic.id)}
                className={
                  'min-h-11 justify-center rounded-pill border px-4 py-2 ' +
                  (selected ? 'border-primary bg-primary-soft' : 'border-border bg-surface')
                }
              >
                <Txt variant="label" className={selected ? 'text-primary' : 'text-muted'}>
                  {topic.name}
                </Txt>
              </Pressable>
            );
          })}
        </View>
      </ScrollView>
      {topics.isPending ? (
        <Txt variant="small" className="text-muted">
          Đang tải chủ đề…
        </Txt>
      ) : null}
      {topics.isError ? (
        <View className="gap-2">
          <Txt variant="small" className="text-danger">
            Chưa tải được chủ đề. Bạn vẫn có thể chọn tất cả hoặc bỏ trống.
          </Txt>
          <Button
            title="Tải lại chủ đề"
            secondary
            disabled={disabled}
            onPress={() => {
              void topics.refetch();
            }}
          />
        </View>
      ) : null}
    </View>
  );
}
