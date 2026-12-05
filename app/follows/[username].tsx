// Seguidores / Seguidos de un usuario, con buscador.
// FASE 4: diseño. FASE 8: listas reales paginadas y seguir/dejar de seguir.
import { useState } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { EmptyState, Header, Screen, SearchBar, SegmentedTabs, UserRow } from '@/components';
import type { Profile } from '@/types';
import { spacing } from '@/theme';

type Tab = 'followers' | 'following';
type UserItem = Pick<Profile, 'id' | 'username' | 'display_name' | 'photo_url' | 'is_verified'>;

export default function FollowsScreen() {
  const params = useLocalSearchParams<{ username: string; tab?: Tab }>();
  const [tab, setTab] = useState<Tab>(params.tab === 'following' ? 'following' : 'followers');
  const [query, setQuery] = useState('');
  // FASE 8: const { users, loadMore } = useFollows(params.username, tab, query);
  const users: UserItem[] = [];

  return (
    <Screen padded={false}>
      <View style={styles.pad}>
        <Header title={`@${params.username}`} />
      </View>
      <SegmentedTabs
        tabs={[
          { key: 'followers', label: 'Seguidores' },
          { key: 'following', label: 'Siguiendo' },
        ]}
        active={tab}
        onChange={setTab}
      />
      <View style={[styles.pad, styles.search]}>
        <SearchBar placeholder="Buscar..." value={query} onChangeText={setQuery} onClear={() => setQuery('')} />
      </View>
      <FlatList
        data={users}
        keyExtractor={(u) => u.id}
        renderItem={({ item }) => <UserRow user={item} actionLabel={tab === 'following' ? 'Siguiendo' : 'Seguir'} />}
        ListEmptyComponent={
          <EmptyState
            icon="people-outline"
            title={tab === 'followers' ? 'Sin seguidores todavía' : 'No sigue a nadie todavía'}
          />
        }
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  pad: { paddingHorizontal: spacing.lg },
  search: { paddingVertical: spacing.md },
});
