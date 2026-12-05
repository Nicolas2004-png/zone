// Bandeja de mensajes (diseño: mensajes.png, pantalla izquierda).
// FASE 4: diseño. FASE 9: conversaciones reales en tiempo real desde Supabase.
import { useMemo, useState } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { ConversationRow, EmptyState, IconButton, Screen, SearchBar, ZoneLogo, ZText } from '@/components';
import type { ConversationPreview } from '@/types';
import { spacing } from '@/theme';

export default function MessagesScreen() {
  const [query, setQuery] = useState('');
  // FASE 9: const { conversations } = useInbox();
  const conversations: ConversationPreview[] = [];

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
          <IconButton name="ellipsis-vertical" label="Más opciones" size={20} />
        </View>
      </View>
      <ZText variant="display" style={styles.title}>
        Mensajes
      </ZText>
      <View style={styles.search}>
        <SearchBar placeholder="Buscar conversaciones..." value={query} onChangeText={setQuery} onClear={() => setQuery('')} />
      </View>

      <FlatList
        data={filtered}
        keyExtractor={(c) => c.id}
        renderItem={({ item }) => <ConversationRow conversation={item} onPress={() => router.push(`/chat/${item.id}`)} />}
        ListEmptyComponent={
          query ? (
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
  title: { paddingHorizontal: spacing.lg, marginTop: spacing.sm },
  search: { paddingHorizontal: spacing.lg, marginTop: spacing.md, marginBottom: spacing.sm },
});
