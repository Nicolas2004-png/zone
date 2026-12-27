import { Modal, Pressable, StyleSheet, View } from 'react-native';
import { Image } from 'expo-image';
import { useVideoPlayer, VideoView } from 'expo-video';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useT } from '@/i18n/useT';
import { colors, spacing, onMedia } from '@/theme';

type Props = { visible: boolean; kind: 'image' | 'video'; uri: string; onClose: () => void };

/** Foto o video a pantalla completa. */
export function MediaViewer({ visible, kind, uri, onClose }: Props) {
  const t = useT();
  return (
    <Modal visible={visible} transparent={false} animationType="fade" onRequestClose={onClose} statusBarTranslucent>
      <SafeAreaView style={styles.root}>
        <Pressable onPress={onClose} hitSlop={14} style={styles.close} accessibilityLabel={t('Cerrar')}>
          <Ionicons name="close" size={28} color={onMedia} />
        </Pressable>
        <View style={styles.body}>
          {kind === 'image' ? (
            <Image source={{ uri }} style={styles.fill} contentFit="contain" />
          ) : (
            visible && <FullVideo uri={uri} />
          )}
        </View>
      </SafeAreaView>
    </Modal>
  );
}

function FullVideo({ uri }: { uri: string }) {
  const player = useVideoPlayer(uri, (p) => {
    p.play();
  });
  return <VideoView player={player} style={styles.fill} contentFit="contain" nativeControls />;
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#000' },
  close: { alignSelf: 'flex-end', padding: spacing.md },
  body: { flex: 1 },
  fill: { flex: 1, width: '100%' },
});
