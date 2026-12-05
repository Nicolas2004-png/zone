// Nuevo mensaje (diseño: mensajes.png, pantalla derecha).
// FASE 4: diseño. FASE 8/9: búsqueda real de usuarios y creación de la conversación.
import { useState } from 'react';
import { FlatList, Pressable, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { EmptyState, Header, Screen, SearchBar, UserRow, ZText } from '@/components';
import type { Profile } from '@/types';
import { colors, spacing } from '@/theme';

type UserItem = Pick<Profile, 'id' | 'username' | 'display_name' | 'photo_url' | 'is_verified'>;

export default function NewMessageScreen() {
  const [query, setQuery] = useState('');
  // FASE 8: const { results } = useUserSearch(query); const { suggested } = useSuggestedUsers();
  const users: UserItem[] = [];

  return (
    <Screen padded={false}>
      <View style={styles.pad}>
        <Header title="Nuevo mensaje" />
        <SearchBar
          placeholder="Buscar usuarios..."
          value={query}
          onChangeText={setQuery}
          onClear={() => setQuery('')}
          autoFocus
        />
      </View>

      <Pressable style={styles.groupRow} accessibilityRole="button">
        <View style={styles.groupIcon}>
          <Ionicons name="people-outline" size={24} color={colors.text} />
        </View>
        <ZText variant="bodyStrong" style={styles.groupText}>
          Crear grupo
        </ZText>
        <Ionicons name="chevron-forward" size={20} color={colors.textSecondary} />
      </Pressable>

      <View style={styles.sectionHeader}>
        <ZText variant="heading">{query ? 'Resultados' : 'Usuarios sugeridos'}</ZText>
      </View>

      <FlatList
        data={users}
        keyExtractor={(u) => u.id}
        renderItem={({ item }) => <UserRow user={item} actionLabel="Enviar" />}
        ListEmptyComponent={
          <EmptyState
            icon={query ? 'search-outline' : 'people-outline'}
            title={query ? 'Sin resultados' : 'Todavía no hay sugerencias'}
            message={
              query
                ? `No encontramos usuarios para "${query}".`
                : 'Cuando haya más personas en ZONE, aquí verás a quién escribirle.'
            }
          />
        }
        keyboardShouldPersistTaps="handled"
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  pad: { paddingHorizontal: spacing.lg, paddingBottom: spacing.md },
  groupRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.divider,
  },
  groupIcon: {
    width: 52,
    height: 52,
    borderRadius: 26,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  groupText: { flex: 1, marginLeft: spacing.md },
  sectionHeader: { paddingHorizontal: spacing.lg, paddingTop: spacing.lg, paddingBottom: spacing.sm },
});
