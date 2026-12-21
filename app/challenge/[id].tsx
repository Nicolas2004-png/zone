// Pantalla de un reto: de qué trata, cuánto falta, botón para participar y las obras (recientes o más votadas).
import { useEffect, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, RefreshControl, StyleSheet, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { ComfortCard, EmptyState, Header, Screen, ZButton, ZText } from '@/components';
import { ZAlert } from '@/components/ZAlert';
import { comfortInfo, tint } from '@/constants/comfort';
import { useAuth } from '@/context/AuthContext';
import { useComfort } from '@/hooks/useComfort';
import { challengeService } from '@/services/challengeService';
import type { Challenge, Post } from '@/types';
import { isActive, daysLeft } from '@/utils/challenge';
import { useT } from '@/i18n/useT';
import { colors, radius, spacing } from '@/theme';

export default function ChallengeScreen() {
  const t = useT();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { user } = useAuth();
  const [challenge, setChallenge] = useState<Challenge | null>();
  const [top, setTop] = useState(false);
  const feed = useComfort(undefined, user?.id, { challengeId: id, top });

  useEffect(() => {
    if (id) void challengeService.get(id).then(setChallenge);
  }, [id]);

  if (challenge === undefined) {
    return (
      <Screen>
        <Header title={t('Reto')} />
        <ActivityIndicator color={colors.text} style={styles.loader} />
      </Screen>
    );
  }
  if (challenge === null) {
    return (
      <Screen>
        <Header title={t('Reto')} />
        <EmptyState icon="trophy-outline" title={t('Este reto no existe')} message={t('Puede que ya no esté disponible.')} />
      </Screen>
    );
  }

  const info = comfortInfo(challenge.category);
  const color = info?.color ?? colors.accent;
  const active = isActive(challenge.starts_at, challenge.ends_at);
  const left = daysLeft(challenge.ends_at);

  const onMore = (post: Post) => {
    if (post.user_id === user?.id) return;
    ZAlert.alert(t('Obra'), undefined, [
      { text: t('Reportar'), onPress: () => router.push(`/report?type=post&id=${post.id}`) },
      { text: t('Cancelar'), style: 'cancel' },
    ]);
  };

  const join = () =>
    router.push(`/comfort/new?challenge=${challenge.id}${challenge.category ? `&category=${challenge.category}` : ''}`);

  return (
    <Screen padded={false}>
      <View style={styles.pad}>
        <Header title={t('Reto de la Zona')} />
      </View>
      <FlatList
        data={feed.posts}
        keyExtractor={(p) => p.id}
        refreshControl={<RefreshControl refreshing={feed.refreshing} onRefresh={() => feed.reload('refresh')} tintColor={colors.text} />}
        contentContainerStyle={styles.list}
        onEndReached={feed.loadMore}
        onEndReachedThreshold={0.6}
        ListHeaderComponent={
          <View>
            <View style={[styles.hero, { backgroundColor: tint(color, 0.1), borderColor: tint(color, 0.5) }]}>
              <Ionicons name="trophy-outline" size={28} color={color} />
              <ZText variant="title" style={styles.title}>
                {challenge.title}
              </ZText>
              {!!challenge.description && <ZText color="textSecondary">{challenge.description}</ZText>}
              <ZText variant="caption" style={{ color, marginTop: spacing.sm }}>
                {info ? `${t(info.label)} · ` : ''}
                {active ? (left <= 1 ? t('Último día') : t('Quedan {n} días', { n: left })) : t('Reto terminado')} · {t('{n} obras', { n: challenge.entries })}
              </ZText>
              {active ? (
                <ZButton title={challenge.joined ? t('Compartir otra obra') : t('Participar')} onPress={join} style={styles.cta} />
              ) : (
                <ZText variant="caption" color="textMuted" style={styles.cta}>
                  {t('Este reto ya cerró. Mira las obras más votadas.')}
                </ZText>
              )}
            </View>
            <View style={styles.sort}>
              {[
                { key: false, label: 'Recientes' },
                { key: true, label: 'Más votadas' },
              ].map((o) => (
                <Pressable
                  key={String(o.key)}
                  onPress={() => setTop(o.key)}
                  style={[styles.sortChip, top === o.key && { backgroundColor: color, borderColor: color }]}
                  accessibilityRole="button"
                >
                  <ZText variant="caption" style={{ color: top === o.key ? colors.onAccent : colors.text }}>
                    {t(o.label)}
                  </ZText>
                </Pressable>
              ))}
            </View>
          </View>
        }
        renderItem={({ item }) => (
          <ComfortCard
            post={item}
            liked={feed.liked.has(item.id)}
            saved={feed.saved.has(item.id)}
            onLike={() => feed.toggleLike(item)}
            onSave={() => feed.toggleSave(item)}
            onComment={() => router.push(`/post/${item.id}`)}
            onMore={() => onMore(item)}
            onPressAuthor={() => item.author?.username && router.push(`/user/${item.author.username}`)}
          />
        )}
        ListEmptyComponent={
          feed.loading ? (
            <ActivityIndicator color={colors.text} style={styles.loader} />
          ) : (
            <EmptyState icon="color-palette-outline" title={t('Aún no hay obras')} message={t('Sé la primera persona en participar.')} />
          )
        }
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  pad: { paddingHorizontal: spacing.lg },
  list: { paddingHorizontal: spacing.lg, paddingBottom: spacing.xl },
  loader: { marginTop: spacing.xl },
  hero: { borderWidth: 1, borderRadius: radius.lg, padding: spacing.lg, marginBottom: spacing.md },
  title: { marginVertical: spacing.sm },
  cta: { marginTop: spacing.md },
  sort: { flexDirection: 'row', gap: spacing.sm, marginBottom: spacing.md },
  sortChip: { borderWidth: 1, borderColor: colors.border, borderRadius: radius.pill, paddingHorizontal: spacing.md, paddingVertical: 6 },
});
