import { Image } from 'expo-image';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Button, Txt } from '@/components/ui';
import { useT } from '@/store/settings';
import { useTheme } from '@/theme';
import { Icon } from './Icon';

export function DialogueCover(props: { uri: string | null; title: string; thumbnail?: boolean }) {
  return <CoverImage key={props.uri ?? 'missing'} {...props} />;
}
function CoverImage({
  uri,
  title,
  thumbnail = false,
}: {
  uri: string | null;
  title: string;
  thumbnail?: boolean;
}) {
  const [failed, setFailed] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const { t } = useT();
  const { colors } = useTheme();
  return (
    <View
      style={[
        thumbnail ? styles.thumbnail : styles.scene,
        { backgroundColor: uri && !failed ? '#FFFFFF' : colors.soft },
      ]}
    >
      {(!uri || failed || !loaded) && (
        <View style={styles.fallback} accessible={false}>
          {(!failed || thumbnail) && <Icon name="chat" color={colors.muted} size={thumbnail ? 22 : 28} />}
          {!thumbnail && failed && (
            <>
              <Txt variant="small" className="text-muted">
                {t('dialogue.imageUnavailable')}
              </Txt>
              <Button
                secondary
                title={t('common.retry')}
                onPress={() => {
                  setLoaded(false);
                  setFailed(false);
                }}
              />
            </>
          )}
        </View>
      )}
      {uri && !failed && (
        <Image
          source={{ uri }}
          accessible={!thumbnail}
          accessibilityLabel={thumbnail ? '' : title}
          contentFit="contain"
          cachePolicy="memory-disk"
          onLoad={() => setLoaded(true)}
          onError={() => setFailed(true)}
          style={StyleSheet.absoluteFill}
        />
      )}
    </View>
  );
}
const styles = StyleSheet.create({
  thumbnail: { width: 90, height: 60, borderRadius: 6, overflow: 'hidden', flexShrink: 0 },
  scene: { width: '100%', height: 112, borderRadius: 8, overflow: 'hidden' },
  fallback: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center', gap: 8 },
});
