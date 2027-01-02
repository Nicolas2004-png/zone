// Inicio: feed social (diseño: login_principal.png, pantalla central).
// Las publicaciones se cargan desde Supabase con paginación, me gusta y guardados.
import { useCallback, useRef, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, RefreshControl, StyleSheet, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Avatar, ChallengeBanner, EmptyState, MomentsRow, FormNotice, IconButton, PostCard, Screen, SegmentedTabs, SideMenu, SuggestedFollows, ZButton, ZoneLogo, ZText } from '@/components';
import { useAuth } from '@/context/AuthContext';
import { useFeed } from '@/hooks/useFeed';
import { useMoments } from '@/hooks/useMoments';
import { usePostViews } from '@/hooks/usePostViews';
import { sharePost } from '@/utils/shareZone';
import { useInbox } from '@/hooks/useInbox';
import { challengeService } from '@/services/challengeService';
import type { Challenge, Post } from '@/types';
import { colors, radius, spacing } from '@/theme';
import { ZAlert } from '@/components/ZAlert';
import { useT } from '@/i18n/useT';

type FeedTab = 'for_you' | 'following' | 'trending';

const TABS: { key: FeedTab; label: string }[] = [
  { key: 'for_you', label: 'Para ti' },
  { key: 'following', label: 'Siguiendo' },
  { key: 'trending', label: 'Tendencias' },
];

const EMPTY: Record<FeedTab, { title: string; message: string }> = {
  for_you: { title: 'Tu feed está vacío', message: 'Cuando tú o las personas que sigues publiquen, aparecerá aquí.' },
  following: { title: 'Aún no sigues a nadie', message: 'Busca personas en Explorar y síguelas para ver sus publicaciones.' },
  trending: { title: 'Sin tendencias todavía', message: 'Las publicaciones más populares de ZONE aparecerán aquí.' },
};

export default function HomeScreen() {
  const t = useT();
  const [tab, setTab] = useState<FeedTab>('for_you');
  const [menuOpen, setMenuOpen] = useState(false);
  const { user, profile } = useAuth();
  const feed = useFeed(tab, user?.id);
  const inbox = useInbox(user?.id);
  const unreadMessages = inbox.conversations.reduce((n, c) => n + (c.muted ? 0 : c.unread_count), 0);
  const moments = useMoments(user?.id);
  const views = usePostViews(user?.id);
  const [challenge, setChallenge] = useState<Challenge | null>(null);

  // Al volver a esta pestaña (p. ej. tras publicar) se actualiza el feed sin mostrar la rueda.
  const firstFocus = useRef(true);
  useFocusEffect(
    useCallback(() => {
      if (firstFocus.current) firstFocus.current = false;
      else void feed.reload('silent');
      void moments.reload();
      void challengeService.active().then(setChallenge);
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [tab]),
  );

  const onMore = (post: Post) => {
    if (post.user_id !== user?.id) {
      ZAlert.alert(t('Publicación'), undefined, [
        { text: t('Reportar'), onPress: () => router.push(`/report?type=post&id=${post.id}`) },
        { text: t('Cancelar'), style: 'cancel' },
      ]);
      return;
    }
    ZAlert.alert(t('Tu publicación'), undefined, [
      { text: t('Estadísticas'), onPress: () => router.push(`/post-stats/${post.id}`) },
      { text: t('Editar'), onPress: () => router.push(`/edit-post/${post.id}`) },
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
        <View style={styles.headerLeft}>
          <IconButton name="menu-outline" label={t('Menú')} onPress={() => setMenuOpen(true)} />
          <ZoneLogo wordmarkOnly size={34} />
        </View>
        <View style={styles.headerIcons}>
          <IconButton name="sparkles-outline" label={t('Zona de confort')} onPress={() => router.push('/comfort')} />
          <IconButton name="chatbubble-ellipses-outline" label={t('Mensajes')} badge={unreadMessages} onPress={() => router.push('/messages')} />
        </View>
      </View>

      <SegmentedTabs tabs={TABS.map((x) => ({ ...x, label: t(x.label) }))} active={tab} onChange={setTab} />

      <FlatList
        data={feed.posts}
        onViewableItemsChanged={views.onViewableItemsChanged}
        viewabilityConfig={views.viewabilityConfig}
        keyExtractor={(p) => p.id}
        renderItem={({ item }) => (
          <PostCard
            post={item}
            liked={feed.liked.has(item.id)}
            saved={feed.saved.has(item.id)}
            onLike={() => feed.toggleLike(item)}
            onSave={() => feed.toggleSave(item)}
            onComment={() => router.push(`/post/${item.id}`)}
            onShare={() => item.author?.username && sharePost(item.author.username, item.description)}
            onMore={() => onMore(item)}
            onPressAuthor={() => item.author?.username && router.push(`/user/${item.author.username}`)}
          />
        )}
        onEndReached={feed.loadMore}
        onEndReachedThreshold={0.6}
        refreshControl={<RefreshControl refreshing={feed.refreshing} onRefresh={() => feed.reload('refresh')} tintColor={colors.text} />}
        ListHeaderComponent={
          <View>
            <MomentsRow mine={moments.mine} others={moments.others} myPhoto={profile?.photo_url} myId={user?.id} />
            {challenge && <ChallengeBanner challenge={challenge} />}
            {!!user && !!profile && <SuggestedFollows myId={user.id} followingCount={profile.following_count} />}
            <Pressable style={styles.composer} onPress={() => router.push('/create')} accessibilityRole="button">
              <Avatar uri={profile?.photo_url} size={36} />
              <ZText color="textSecondary" style={styles.composerText}>
                {t('¿Qué estás pensando?')}
              </ZText>
              <Ionicons name="image-outline" size={22} color={colors.text} />
            </Pressable>
          </View>
        }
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
            icon="newspaper-outline"
            title={t(EMPTY[tab].title)}
            message={t(EMPTY[tab].message)}
            actionLabel={tab === 'following' ? t('Explorar personas') : t('Crear publicación')}
            onAction={() => router.push(tab === 'following' ? '/explore' : '/create')}
          />
          )
        }
        showsVerticalScrollIndicator={false}
      />
      <SideMenu visible={menuOpen} onClose={() => setMenuOpen(false)} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
  },
  headerLeft: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  headerIcons: { flexDirection: 'row', gap: spacing.lg },
  composer: {
    flexDirection: 'row',
    alignItems: 'center',
    margin: spacing.lg,
    padding: spacing.md,
    borderRadius: radius.lg,
    backgroundColor: colors.surface,
  },
  composerText: { flex: 1, marginLeft: spacing.md },
  footer: { marginVertical: spacing.xl },
  errorBox: { padding: spacing.lg, gap: spacing.md },
});
