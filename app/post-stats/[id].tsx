// Estadísticas de una publicación tuya: personas que la vieron, me gusta, comentarios y guardados.
import { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { EmptyState, Header, Screen, ZText } from '@/components';
import { postService } from '@/services/postService';
import { formatCount, timeAgo } from '@/utils/format';
import { useT } from '@/i18n/useT';
import { colors, radius, spacing } from '@/theme';

type Stats = NonNullable<Awaited<ReturnType<typeof postService.stats>>>;

export default function PostStatsScreen() {
  const t = useT();
  const { id } = useLocalSearchParams<{ id: string }>();
  const [stats, setStats] = useState<Stats | null>();

  useEffect(() => {
    let alive = true;
    void postService.stats(id ?? '').then((s) => alive && setStats(s));
    return () => {
      alive = false;
    };
  }, [id]);

  const items: { icon: 'eye-outline' | 'heart-outline' | 'chatbubble-outline' | 'bookmark-outline'; label: string; value: number }[] = stats
    ? [
        { icon: 'eye-outline', label: 'Personas que la vieron', value: stats.views },
        { icon: 'heart-outline', label: 'Me gusta', value: stats.likes },
        { icon: 'chatbubble-outline', label: 'Comentarios', value: stats.comments },
        { icon: 'bookmark-outline', label: 'Guardados', value: stats.saves },
      ]
    : [];

  return (
    <Screen padded={false}>
      <Header title={t('Estadísticas')} />
      {stats === undefined ? (
        <ActivityIndicator color={colors.text} style={styles.loader} />
      ) : stats === null ? (
        <EmptyState icon="alert-circle-outline" title={t('No se pudo cargar')} message={t('Solo la persona que publicó puede ver las estadísticas.')} />
      ) : (
        <View style={styles.body}>
          <ZText variant="caption" color="textSecondary">
            {t('Publicada')} {timeAgo(stats.created_at)}
          </ZText>
          <View style={styles.grid}>
            {items.map((x) => (
              <View key={x.label} style={styles.card}>
                <Ionicons name={x.icon} size={24} color={colors.text} />
                <ZText variant="title">{formatCount(x.value)}</ZText>
                <ZText variant="caption" color="textSecondary" center>
                  {t(x.label)}
                </ZText>
              </View>
            ))}
          </View>
          <ZText variant="caption" color="textMuted">
            {t('Las vistas cuentan personas distintas y son anónimas: no se muestra quién vio tu publicación.')}
          </ZText>
        </View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  loader: { marginTop: spacing.xxl },
  body: { padding: spacing.lg, gap: spacing.lg },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md },
  card: {
    width: '47.5%',
    alignItems: 'center',
    gap: spacing.xs,
    paddingVertical: spacing.xl,
    paddingHorizontal: spacing.md,
    borderRadius: radius.lg,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
});
