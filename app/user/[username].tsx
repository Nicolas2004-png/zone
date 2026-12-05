// Perfil de otro usuario: seguir, enviar mensaje, ver publicaciones.
// Respeta cuentas privadas: sin seguir, solo se ve la cabecera.
// FASE 4: diseño. FASE 8: datos reales y solicitudes de seguimiento.
import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { EmptyState, Header, IconButton, PostGrid, ProfileHeader, Screen, SegmentedTabs } from '@/components';
import type { Post, Profile } from '@/types';
import { spacing } from '@/theme';

type Tab = 'posts' | 'photos' | 'videos';

const TABS: { key: Tab; label: string }[] = [
  { key: 'posts', label: 'Publicaciones' },
  { key: 'photos', label: 'Fotos' },
  { key: 'videos', label: 'Videos' },
];

export default function UserProfileScreen() {
  const { username } = useLocalSearchParams<{ username: string }>();
  const [tab, setTab] = useState<Tab>('posts');
  // FASE 8: const { profile, followState, follow, posts, loading } = useUserProfile(username);
  const profile: Profile | null = null;
  const posts: Post[] = [];
  const canSeePosts = true; // FASE 8: !profile.is_private || followState === 'following'

  return (
    <Screen padded={false}>
      <View style={styles.pad}>
        <Header
          title={`@${username}`}
          right={<IconButton name="ellipsis-vertical" size={20} label="Más opciones (bloquear, reportar)" />}
        />
      </View>
      <ScrollView>
        {profile ? (
          <ProfileHeader
            profile={profile}
            isMe={false}
            onMessage={() => router.push('/messages/new')}
            onPressFollowers={() => router.push(`/follows/${username}?tab=followers`)}
            onPressFollowing={() => router.push(`/follows/${username}?tab=following`)}
          />
        ) : (
          <EmptyState
            icon="person-outline"
            title="Usuario no disponible"
            message="Los perfiles se cargarán desde la base de datos en la Fase 8."
          />
        )}

        {profile && canSeePosts && (
          <>
            <SegmentedTabs tabs={TABS} active={tab} onChange={setTab} />
            {posts.length > 0 ? <PostGrid posts={posts} /> : <EmptyState icon="grid-outline" title="Sin publicaciones" />}
          </>
        )}
        {profile && !canSeePosts && (
          <EmptyState
            icon="lock-closed-outline"
            title="Esta cuenta es privada"
            message="Sigue a esta cuenta para ver sus fotos y videos."
          />
        )}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  pad: { paddingHorizontal: spacing.lg },
});
