// Bandeja de mensajes (diseño: mensajes.png, pantalla izquierda).
// Conversaciones reales, ordenadas por la más reciente y actualizadas en tiempo real.
import { useCallback, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, FlatList, RefreshControl, StyleSheet, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { ConversationRow, EmptyState, FormNotice, IconButton, Screen, SearchBar, ZButton, ZoneLogo, ZText } from '@/components';
import { useAuth } from '@/context/AuthContext';
import { useInbox } from '@/hooks/useInbox';
import { colors, spacing } from '@/theme';

export default function MessagesScreen() {
  const [query, setQuery] = useState('');
  const { user } = useAuth();
  const { conversations, loading, error, reload } = useInbox(user?.id);
  const [refreshing, setRefreshing] = useState(false);

  // Al volver a esta pestaña (p. ej. tras leer un chat) se actualizan los "sin leer".
  const first = useRef(true);
  useFocusEffect(
    useCallback(() => {
      if (first.current) first.current = false;
      else void reload(true);
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []),
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return conversations;
    return conversations.filter(
      (c) => c.title.toLowerCase().includes(q) || (c.username ?? '').toLowerCase().includes(q),
    );
  }, [conversations, query]);

  return (
    <Screen padded={false}>
      <View style={styles.header}>
        <ZoneLogo wordmarkOnly size={34} />
        <View style={styles.icons}>
          <IconButton name="create-outline" label="Nuevo mensaje" onPress={() => router.push('/messages/new')} />
        </View>
      </View>
      <ZText variant="display" style={styles.title}>
        Mensajes
      </ZText>
      <View style={styles.search}>
        <SearchBar placeholder="Buscar conversaciones..." value={query} onChangeText={setQuery} onClear={() => setQuery('')} />
      </View>

      <FlatList
        data={loading ? [] : filtered}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            tintColor={colors.text}
            onRefresh={async () => {
              setRefreshing(true);
              await reload(true);
              setRefreshing(false);
            }}
          />
        }
        keyExtractor={(c) => c.id}
        renderItem={({ item }) => <ConversationRow conversation={item} onPress={() => router.push(`/chat/${item.id}`)} />}
        ListEmptyComponent={
          loading ? (
            <ActivityIndicator color={colors.text} style={styles.loader} />
          ) : error ? (
            <View style={styles.errorBox}>
              <FormNotice message={error} />
              <ZButton title="Reintentar" variant="outline" onPress={() => reload()} />
            </View>
          ) : query ? (
            <EmptyState icon="search-outline" title="Sin resultados" message={`Ninguna conversación coincide con "${query}".`} />
          ) : (
            <EmptyState
              icon="chatbubbles-outline"
              title="Aún no tienes mensajes"
              message="Escríbele a alguien para empezar una conversación."
              actionLabel="Nuevo mensaje"
              onAction={() => router.push('/messages/new')}
            />
          )
        }
        keyboardShouldPersistTaps="handled"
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
  icons: { flexDirection: 'row', alignItems: 'center', gap: spacing.lg },
  loader: { marginTop: spacing.xxl },
  errorBox: { padding: spacing.lg, gap: spacing.md },
  title: { paddingHorizontal: spacing.lg, marginTop: spacing.sm },
  search: { paddingHorizontal: spacing.lg, marginTop: spacing.md, marginBottom: spacing.sm },
});
