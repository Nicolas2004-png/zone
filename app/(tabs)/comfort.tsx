// Zona (de confort): arte e ideas de la comunidad. Feed propio, con color por categoría.
import { useCallback, useRef, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { ChallengeBanner, ComfortCard, EmptyState, FormNotice, Screen, ZButton, ZText } from '@/components';
import { ZAlert } from '@/components/ZAlert';
import { COMFORT_CATEGORIES, tint } from '@/constants/comfort';
import { useAuth } from '@/context/AuthContext';
import { useComfort } from '@/hooks/useComfort';
import { challengeService } from '@/services/challengeService';
import type { Challenge, ComfortCategory, Post } from '@/types';
import { colors, fonts, radius, spacing } from '@/theme';
import { useT } from '@/i18n/useT';

export default function ComfortScreen() {
  const t = useT();
  const { user } = useAuth();
  const [category, setCategory] = useState<ComfortCategory>();
  const feed = useComfort(category, user?.id);
  const [challenge, setChallenge] = useState<Challenge | null>(null);

  // Al volver a la pestaña (p. ej. tras compartir una obra) se actualiza sin mostrar la rueda.
  const firstFocus = useRef(true);
  useFocusEffect(
    useCallback(() => {
      if (firstFocus.current) firstFocus.current = false;
      else void feed.reload('silent');
      void challengeService.active().then(setChallenge);
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [category]),
  );

  const onMore = (post: Post) => {
    if (post.user_id !== user?.id) {
      ZAlert.alert(t('Obra'), undefined, [
        { text: t('Reportar'), onPress: () => router.push(`/report?type=post&id=${post.id}`) },
        { text: t('Cancelar'), style: 'cancel' },
      ]);
      return;
    }
    ZAlert.alert(t('Tu obra'), undefined, [
      {
        text: t('Eliminar'),
        style: 'destructive',
        onPress: () =>
          ZAlert.alert(t('¿Eliminar publicación?'), t('Esta acción no se puede deshacer.'), [
            { text: t('Cancelar'), style: 'cancel' },
            {
              text: t('Eliminar'),
              style: 'destructive',
              onPress: async () => {
                const r = await feed.remove(post);
                if (!r.ok) ZAlert.alert(t('No se pudo eliminar'), r.error);
              },
            },
          ]),
      },
      { text: t('Cancelar'), style: 'cancel' },
    ]);
  };

  return (
    <Screen padded={false}>
      <View style={styles.header}>
        <View style={styles.titleBox}>
          <ZText variant="display" style={styles.title}>
            {t('Zona')}
          </ZText>
          <ZText variant="caption" color="textSecondary">
            {t('Arte e ideas de la comunidad')}
          </ZText>
        </View>
        <Pressable style={styles.share} onPress={() => router.push('/comfort/new')} accessibilityRole="button">
          <Ionicons name="add" size={20} color={colors.onAccent} />
          <ZText variant="caption" style={styles.shareText}>
            {t('Compartir')}
          </ZText>
        </Pressable>
      </View>

      {challenge && <ChallengeBanner challenge={challenge} />}

      <View style={styles.chipsWrap}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
          <CategoryChip label={t('Todo')} color={colors.accent} icon="apps-outline" selected={!category} onPress={() => setCategory(undefined)} />
          {COMFORT_CATEGORIES.map((c) => (
            <CategoryChip key={c.value} label={t(c.label)} color={c.color} icon={c.icon} selected={category === c.value} onPress={() => setCategory(c.value)} />
          ))}
        </ScrollView>
      </View>

      <FlatList
        data={feed.posts}
        keyExtractor={(p) => p.id}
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
        onEndReached={feed.loadMore}
        onEndReachedThreshold={0.6}
        refreshControl={<RefreshControl refreshing={feed.refreshing} onRefresh={() => feed.reload('refresh')} tintColor={colors.text} />}
        contentContainerStyle={styles.list}
        ListFooterComponent={feed.loadingMore ? <ActivityIndicator color={colors.text} style={styles.footer} /> : undefined}
        ListEmptyComponent={
          feed.loading ? (
            <ActivityIndicator color={colors.text} style={styles.footer} />
          ) : feed.error ? (
            <View style={styles.errorBox}>
              <FormNotice message={feed.error} />
              <ZButton title={t('Reintentar')} variant="outline" onPress={() => feed.reload('initial')} />
            </View>
          ) : (
            <EmptyState
              icon="color-palette-outline"
              title={t('Aún no hay obras aquí')}
              message={t('Sé la primera persona en compartir algo en esta categoría.')}
              actionLabel={t('Compartir una obra')}
              onAction={() => router.push('/comfort/new')}
            />
          )
        }
        showsVerticalScrollIndicator={false}
      />
    </Screen>
  );
}

function CategoryChip({
  label,
  color,
  icon,
  selected,
  onPress,
}: {
  label: string;
  color: string;
  icon: keyof typeof Ionicons.glyphMap;
  selected: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      style={[styles.chip, { borderColor: tint(color, selected ? 1 : 0.4), backgroundColor: selected ? color : tint(color, 0.08) }]}
    >
      <Ionicons name={icon} size={15} color={selected ? colors.onAccent : color} />
      <ZText variant="caption" style={[styles.chipText, { color: selected ? colors.onAccent : colors.text }]}>
        {label}
      </ZText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: spacing.lg, paddingTop: spacing.sm },
  titleBox: { flex: 1 },
  title: { fontSize: 32, lineHeight: 38 },
  share: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.accent, borderRadius: radius.pill, paddingVertical: 9, paddingLeft: 10, paddingRight: 16 },
  shareText: { color: colors.onAccent, fontFamily: fonts.semibold, marginLeft: 2 },
  chipsWrap: { marginTop: spacing.lg, marginBottom: spacing.md },
  chips: { paddingHorizontal: spacing.lg, gap: spacing.sm },
  chip: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderRadius: radius.pill, paddingHorizontal: 14, paddingVertical: 8 },
  chipText: { marginLeft: 6, fontFamily: fonts.medium },
  list: { paddingTop: spacing.sm, paddingBottom: spacing.xl },
  footer: { marginVertical: spacing.xl },
  errorBox: { padding: spacing.lg, gap: spacing.md },
});
