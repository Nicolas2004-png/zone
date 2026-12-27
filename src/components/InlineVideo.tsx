import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useVideoPlayer, VideoView } from 'expo-video';
import { Ionicons } from '@expo/vector-icons';
import { useT } from '@/i18n/useT';
import { colors, radius, onMedia } from '@/theme';

/**
 * Video dentro de una publicación. Mientras no se toca solo muestra un recuadro con el botón de play
 * (así el feed no carga muchos videos a la vez ni gasta datos). Al tocar, se reproduce con controles.
 */
export function InlineVideo({ uri, style }: { uri: string; style?: object }) {
  const t = useT();
  const [active, setActive] = useState(false);
  return (
    <View style={[styles.box, style]}>
      {active ? (
        <Player uri={uri} />
      ) : (
        <Pressable style={styles.cover} onPress={() => setActive(true)} accessibilityRole="button" accessibilityLabel={t('Reproducir video')}>
          <View style={styles.play}>
            <Ionicons name="play" size={26} color={onMedia} />
          </View>
        </Pressable>
      )}
    </View>
  );
}

function Player({ uri }: { uri: string }) {
  const player = useVideoPlayer(uri, (p) => {
    p.loop = false;
    p.play();
  });
  useEffect(() => () => player.pause(), [player]);
  return <VideoView player={player} style={StyleSheet.absoluteFill} contentFit="contain" nativeControls />;
}

const styles = StyleSheet.create({
  box: { aspectRatio: 4 / 3, borderRadius: radius.lg, overflow: 'hidden', backgroundColor: colors.surface },
  cover: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center' },
  play: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: 'rgba(0,0,0,0.55)',
    borderWidth: 1,
    borderColor: colors.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
