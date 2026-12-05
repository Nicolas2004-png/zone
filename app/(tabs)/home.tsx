// Inicio: feed social (diseño: login_principal.png, pantalla central).
// FASE 4: diseño. FASE 7: las publicaciones se cargan desde Supabase con paginación.
import { useState } from 'react';
import { FlatList, Pressable, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Avatar, EmptyState, IconButton, PostCard, Screen, SegmentedTabs, ZoneLogo, ZText } from '@/components';
import type { Post } from '@/types';
import { colors, radius, spacing } from '@/theme';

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
  const [tab, setTab] = useState<FeedTab>('for_you');
  // FASE 7: const { posts, loadMore, refresh, refreshing } = useFeed(tab);
  const posts: Post[] = [];

  return (
    <Screen padded={false}>
      <View style={styles.header}>
        <ZoneLogo wordmarkOnly size={34} />
        <View style={styles.headerIcons}>
          <IconButton name="search-outline" label="Buscar" onPress={() => router.push('/explore')} />
          <IconButton name="notifications-outline" label="Notificaciones" onPress={() => router.push('/notifications')} />
        </View>
      </View>

      <SegmentedTabs tabs={TABS} active={tab} onChange={setTab} />

      <FlatList
        data={posts}
        keyExtractor={(p) => p.id}
        renderItem={({ item }) => <PostCard post={item} />}
        ListHeaderComponent={
          <Pressable style={styles.composer} onPress={() => router.push('/create')} accessibilityRole="button">
            <Avatar size={36} />
            <ZText color="textSecondary" style={styles.composerText}>
              ¿Qué estás pensando?
            </ZText>
            <Ionicons name="image-outline" size={22} color={colors.text} />
          </Pressable>
        }
        ListEmptyComponent={
          <EmptyState
            icon="newspaper-outline"
            title={EMPTY[tab].title}
            message={EMPTY[tab].message}
            actionLabel={tab === 'following' ? 'Explorar personas' : 'Crear publicación'}
            onAction={() => router.push(tab === 'following' ? '/explore' : '/create')}
          />
        }
        showsVerticalScrollIndicator={false}
      />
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
});
