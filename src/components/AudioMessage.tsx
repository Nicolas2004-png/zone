import { useEffect } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';
import { useAudioPlayer, useAudioPlayerStatus } from 'expo-audio';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing } from '@/theme';
import { ZText } from './ZText';

const clock = (s: number) => {
  const t = Math.max(0, Math.round(s));
  return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`;
};

/** Nota de voz: botón de reproducir/pausar, barra de progreso y duración. */
export function AudioMessage({ uri, sending }: { uri: string | null; sending?: boolean }) {
  if (!uri || sending) {
    return (
      <View style={styles.row}>
        <ActivityIndicator color={colors.accent} />
        <View style={styles.track} />
      </View>
    );
  }
  return <Player uri={uri} />;
}

function Player({ uri }: { uri: string }) {
  const player = useAudioPlayer({ uri });
  const status = useAudioPlayerStatus(player);

  // Al terminar, vuelve al inicio para poder repetirla
  useEffect(() => {
    if (status.didJustFinish) {
      player.pause(); // en Android, al terminar puede seguir "reproduciendo"; se detiene antes de rebobinar
      void player.seekTo(0);
    }
  }, [status.didJustFinish, player]);

  // Respaldo: si llegó al final y sigue marcada como reproduciendo, se detiene
  useEffect(() => {
    if (status.playing && status.duration > 0 && status.currentTime >= status.duration - 0.05) {
      player.pause();
      void player.seekTo(0);
    }
  }, [status.playing, status.currentTime, status.duration, player]);

  const toggle = () => {
    if (status.playing) player.pause();
    else player.play();
  };
  const progress = status.duration > 0 ? Math.min(1, status.currentTime / status.duration) : 0;
  const shown = status.playing && status.currentTime > 0 ? status.currentTime : status.duration;

  return (
    <View style={styles.row}>
      <Pressable onPress={toggle} hitSlop={8} accessibilityLabel={status.playing ? 'Pausar' : 'Reproducir'} style={styles.btn}>
        <Ionicons name={status.playing ? 'pause' : 'play'} size={18} color={colors.onAccent} />
      </Pressable>
      <View style={styles.track}>
        <View style={[styles.fill, { width: `${progress * 100}%` }]} />
      </View>
      <ZText variant="small" color="textSecondary" style={styles.time}>
        {clock(shown)}
      </ZText>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', width: 200, marginBottom: 2 },
  btn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  track: { flex: 1, height: 4, borderRadius: 2, backgroundColor: colors.border, marginHorizontal: spacing.sm, overflow: 'hidden' },
  fill: { height: 4, backgroundColor: colors.accent },
  time: { minWidth: 34, textAlign: 'right' },
});
