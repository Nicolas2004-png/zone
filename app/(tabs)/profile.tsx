// Mi perfil (diseño: perfil.png, pantalla izquierda).
// Datos del usuario con sesión iniciada. FASE 8: publicaciones, guardados y contadores reales.
import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import {
  EmptyState,
  FormNotice,
  IconButton,
  PostGrid,
  ProfileHeader,
  Screen,
  SegmentedTabs,
  ZoneLogo,
} from '@/components';
import type { Post } from '@/types';
import { spacing } from '@/theme';
import { useAuth } from '@/context/AuthContext';

type ProfileTab = 'posts' | 'photos' | 'videos' | 'saved';

const PROFILE_TABS: { key: ProfileTab; label: string }[] = [
  { key: 'posts', label: 'Publicaciones' },
  { key: 'photos', label: 'Fotos' },
  { key: 'videos', label: 'Videos' },
  { key: 'saved', label: 'Guardados' },
];

const EMPTY: Record<ProfileTab, { icon: 'grid-outline' | 'image-outline' | 'videocam-outline' | 'bookmark-outline'; title: string }> = {
  posts: { icon: 'grid-outline', title: 'Aún no has publicado' },
  photos: { icon: 'image-outline', title: 'Sin fotos todavía' },
  videos: { icon: 'videocam-outline', title: 'Sin videos todavía' },
  saved: { icon: 'bookmark-outline', title: 'Nada guardado' },
};

export default function MyProfileScreen() {
  const [tab, setTab] = useState<ProfileTab>('posts');
  const { profile } = useAuth();
  // FASE 8: const { posts } = useProfilePosts(profile.id, tab);
  const posts: Post[] = [];

  return (
    <Screen padded={false}>
      <View style={styles.header}>
        <ZoneLogo wordmarkOnly size={34} />
        <View style={styles.icons}>
          <IconButton name="settings-outline" label="Configuración" onPress={() => router.push('/settings')} />
          <IconButton name="share-outline" label="Compartir perfil" />
        </View>
      </View>

      <ScrollView showsVerticalScrollIndicator={false}>
        {profile ? (
          <ProfileHeader profile={profile} isMe onEdit={() => router.push('/settings/edit-profile')} />
        ) : (
          <View style={styles.notice}>
            <FormNotice tone="error" message="No se pudo cargar tu perfil." />
          </View>
        )}

        <SegmentedTabs tabs={PROFILE_TABS} active={tab} onChange={setTab} />

        {posts.length > 0 ? (
          <PostGrid posts={posts} />
        ) : (
          <EmptyState
            icon={EMPTY[tab].icon}
            title={EMPTY[tab].title}
            actionLabel={tab === 'saved' ? undefined : 'Crear publicación'}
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
  },
  icons: { flexDirection: 'row', gap: spacing.lg },
  notice: { paddingHorizontal: spacing.lg, paddingVertical: spacing.md },
});
