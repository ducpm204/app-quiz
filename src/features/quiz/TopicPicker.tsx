import { useT } from '@/store/settings';
import { Pressable, ScrollView, View } from 'react-native';
import { Button, Txt } from '@/components/ui';
import { useTopics } from './hooks';

export default function TopicPicker({
  value,
  onChange,
  disabled = false,
  emptyLabel,
}: {
  value?: number | null;
  onChange: (topicId: number | undefined) => void;
  disabled?: boolean;
  emptyLabel?: string;
}) {
  const { t } = useT();
  const topics = useTopics();
  return (
    <View className="gap-2">
      <Txt variant="label" className="text-muted">
        {t('quiz.topic')}
      </Txt>
      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        <View className="flex-row gap-2">
          {[{ id: undefined, name: emptyLabel ?? t('quiz.allTopics') }, ...(topics.data ?? [])].map(
            (topic) => {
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
                    'min-h-12 justify-center rounded-base border px-4 py-2 ' +
                    (selected ? 'border-primary bg-primary-soft' : 'border-border bg-surface')
                  }
                >
                  <Txt variant="label" className={selected ? 'text-primary' : 'text-muted'}>
                    {topic.name}
                  </Txt>
                </Pressable>
              );
            },
          )}
        </View>
      </ScrollView>
      {topics.isPending ? (
        <Txt variant="small" className="text-muted">
          {t('quiz.loadingTopics')}
        </Txt>
      ) : null}
      {topics.isError ? (
        <View className="gap-2">
          <Txt variant="small" className="text-danger">
            {t('quiz.topicsFailed')}
          </Txt>
          <Button
            title={t('quiz.reloadTopics')}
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
