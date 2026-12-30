// Mi perfil (diseño: perfil.png, pantalla izquierda).
// Perfil del usuario con sesión: datos, contadores y sus publicaciones, fotos, videos y guardados reales.
import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import {
  EmptyState,
  FormNotice,
  IconButton,
  IconTabs,
  PostGrid,
  ProfileHeader,
  SavedCollections,
  ZAlert,
  Screen,
  ZButton,
  ZoneLogo,
} from '@/components';
import { useProfilePosts, type ProfileTab } from '@/hooks/useProfilePosts';
import { colors, spacing } from '@/theme';
import { useAuth } from '@/context/AuthContext';
import { useMomentRing } from '@/hooks/useMomentRing';
import { useBadges } from '@/hooks/useBadges';
import { shareProfile } from '@/utils/shareZone';
import { useT } from '@/i18n/useT';
import { postService } from '@/services/postService';
import type { Collection, Post } from '@/types';

const PROFILE_TABS: { key: ProfileTab; label: string; icon: 'grid-outline' | 'bookmark-outline' | 'film-outline' | 'heart-outline' }[] = [
  { key: 'posts', label: 'Publicaciones', icon: 'grid-outline' },
  { key: 'saved', label: 'Guardados', icon: 'bookmark-outline' },
  { key: 'videos', label: 'Reels', icon: 'film-outline' },
  { key: 'liked', label: 'Me gusta', icon: 'heart-outline' },
];

const EMPTY: Record<ProfileTab, { icon: 'grid-outline' | 'image-outline' | 'videocam-outline' | 'bookmark-outline' | 'heart-outline'; title: string }> = {
  posts: { icon: 'grid-outline', title: 'Aún no has publicado' },
  photos: { icon: 'image-outline', title: 'Sin fotos todavía' },
  videos: { icon: 'videocam-outline', title: 'Sin reels todavía' },
  saved: { icon: 'bookmark-outline', title: 'Nada guardado' },
  liked: { icon: 'heart-outline', title: 'Aún no te ha gustado nada' },
};

export default function MyProfileScreen() {
  const t = useT();
  const [tab, setTab] = useState<ProfileTab>('posts');
  const { profile, refreshProfile } = useAuth();
  const [collections, setCollections] = useState<Collection[]>([]);
  const [collectionId, setCollectionId] = useState<string>();
  const { posts, loading, loadingMore, hasMore, error, reload, loadMore } = useProfilePosts(profile?.id, tab, collectionId);

  const loadCollections = useCallback(async () => {
    if (profile?.id) setCollections(await postService.listCollections(profile.id));
  }, [profile?.id]);
  useEffect(() => {
    if (tab === 'saved') void loadCollections();
  }, [tab, loadCollections]);

  const createCollection = async (name: string) => {
    if (!profile) return;
    const r = await postService.createCollection(profile.id, name);
    if (!r.ok) return r.error;
    await loadCollections();
    setCollectionId(r.collection?.id);
  };

  const collectionMenu = (c: Collection) =>
    ZAlert.alert(c.name, undefined, [
      {
        text: t('Eliminar colección'),
        style: 'destructive',
        onPress: () =>
          ZAlert.alert(t('¿Eliminar colección?'), t('Las publicaciones no se borran: siguen en Guardados.'), [
            { text: t('Cancelar'), style: 'cancel' },
            {
              text: t('Eliminar'),
              style: 'destructive',
              onPress: async () => {
                const r = await postService.deleteCollection(c.id);
                if (!r.ok) return ZAlert.alert(t('No se pudo eliminar'), r.error);
                if (collectionId === c.id) setCollectionId(undefined);
                await loadCollections();
              },
            },
          ]),
      },
      { text: t('Cancelar'), style: 'cancel' },
    ]);

  const savedMenu = (p: Post) => {
    if (tab !== 'saved' || !profile) return;
    const move = async (id: string | null) => {
      const r = await postService.moveToCollection(profile.id, p.id, id);
      if (!r.ok) return ZAlert.alert(t('No se pudo mover'), r.error);
      void reload(true);
    };
    ZAlert.alert(t('Mover a una colección'), undefined, [
      ...collections.filter((c) => c.id !== collectionId).map((c) => ({ text: c.name, onPress: () => move(c.id) })),
      ...(collectionId ? [{ text: t('Quitar de esta colección'), onPress: () => move(null) }] : []),
      { text: t('Cancelar'), style: 'cancel' as const },
    ]);
  };
  const [refreshing, setRefreshing] = useState(false);
  const momentRing = useMomentRing(profile?.id);
  const { badges } = useBadges(profile?.id);

  // Al volver a esta pestaña se actualizan contadores y publicaciones (sin mostrar la rueda).
  const firstFocus = useRef(true);
  useFocusEffect(
    useCallback(() => {
      if (firstFocus.current) firstFocus.current = false;
      else {
        void refreshProfile();
        void reload(true);
      }
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [tab]),
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await Promise.all([refreshProfile(), reload(true)]);
    setRefreshing(false);
  };

  return (
    <Screen padded={false}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.text} />}
      >
        <View style={styles.header}>
          <ZoneLogo wordmarkOnly size={34} />
          <View style={styles.icons}>
            <IconButton name="share-outline" label={t('Compartir perfil')} onPress={() => profile && shareProfile(profile.username)} />
          </View>
        </View>

        {profile ? (
          <ProfileHeader
            profile={profile}
            isMe
            momentRing={momentRing}
            badges={badges}
            onPressBadges={() => router.push(`/badges/${profile.username}`)}
            onPressAvatar={() => router.push(`/moments/${profile.id}`)}
            onEdit={() => router.push('/settings/edit-profile')}
            onPressFollowers={() => router.push(`/follows/${profile.username}?tab=followers`)}
            onPressFollowing={() => router.push(`/follows/${profile.username}?tab=following`)}
          />
        ) : (
          <View style={styles.notice}>
            <FormNotice tone="error" message={t('No se pudo cargar tu perfil.')} />
          </View>
        )}

        <IconTabs tabs={PROFILE_TABS.map((x) => ({ ...x, label: t(x.label) }))} active={tab} onChange={setTab} />

        {tab === 'saved' && (
          <SavedCollections
            collections={collections}
            active={collectionId}
            onSelect={setCollectionId}
            onCreate={createCollection}
            onLongPress={collectionMenu}
          />
        )}

        {loading ? (
          <ActivityIndicator color={colors.text} style={styles.loader} />
        ) : error ? (
          <View style={styles.notice}>
            <FormNotice tone="error" message={t('No se pudo cargar. Revisa tu conexión.')} />
            <ZButton title={t('Reintentar')} variant="outline" onPress={() => reload()} />
          </View>
        ) : posts.length > 0 ? (
          <>
            <PostGrid posts={posts} onPressPost={(p) => router.push(`/post/${p.id}`)} onLongPressPost={savedMenu} />
            {hasMore && (
              <ZButton title={t('Ver más')} variant="ghost" loading={loadingMore} onPress={loadMore} style={styles.more} />
            )}
          </>
        ) : (
          <EmptyState
            icon={EMPTY[tab].icon}
            title={t(EMPTY[tab].title)}
            message={tab === 'saved' ? (collectionId ? t('Mantén pulsada una publicación guardada para moverla a esta colección.') : t('Toca el marcador de una publicación para guardarla aquí.')) : tab === 'liked' ? t('Las publicaciones que te gusten aparecerán aquí.') : undefined}
            actionLabel={tab === 'saved' || tab === 'liked' ? undefined : t('Crear publicación')}
            onAction={() => router.push('/create')}
          />
        )}
      </ScrollView>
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
    zIndex: 2,
  },
  icons: { flexDirection: 'row', gap: spacing.lg },
  notice: { paddingHorizontal: spacing.lg, paddingVertical: spacing.md, gap: spacing.md },
  loader: { marginVertical: spacing.xxl },
  more: { marginVertical: spacing.lg },
});
