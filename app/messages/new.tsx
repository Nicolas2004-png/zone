// Nuevo mensaje: busca a una persona y abre el chat (o crea un grupo).
import { useEffect, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { EmptyState, Header, Screen, SearchBar, UserRow, ZText } from '@/components';
import { useAuth } from '@/context/AuthContext';
import { messageService } from '@/services/messageService';
import { profileService, type PersonResult } from '@/services/profileService';
import { colors, spacing } from '@/theme';
import { ZAlert } from '@/components/ZAlert';

export default function NewMessageScreen() {
  const { user } = useAuth();
  const [query, setQuery] = useState('');
  const [users, setUsers] = useState<PersonResult[]>([]);
  const [loading, setLoading] = useState(true);
  const [opening, setOpening] = useState<string>();

  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    setLoading(true);
    const t = setTimeout(async () => {
      const list = query.trim() ? await profileService.search(query) : await profileService.contacts(user.id);
      if (cancelled) return;
      setUsers(list.filter((p) => p.id !== user.id));
      setLoading(false);
    }, query.trim() ? 400 : 0);
    return () => {
      cancelled = true;
      clearTimeout(t);
    };
  }, [query, user]);

  const open = async (person: PersonResult) => {
    setOpening(person.id);
    const r = await messageService.startDirect(person.id);
    setOpening(undefined);
    if (!r.ok) return ZAlert.alert('No se pudo abrir el chat', r.error);
    router.replace(`/chat/${r.data}`);
  };

  return (
    <Screen padded={false}>
      <View style={styles.pad}>
        <Header title="Nuevo mensaje" />
        <SearchBar placeholder="Buscar usuarios..." value={query} onChangeText={setQuery} onClear={() => setQuery('')} autoFocus />
      </View>

      <Pressable style={styles.groupRow} accessibilityRole="button" onPress={() => router.push('/messages/group')}>
        <View style={styles.groupIcon}>
          <Ionicons name="people-outline" size={24} color={colors.accent} />
        </View>
        <ZText variant="bodyStrong" style={styles.groupText}>
          Crear grupo
        </ZText>
        <Ionicons name="chevron-forward" size={20} color={colors.textSecondary} />
      </Pressable>

      <View style={styles.sectionHeader}>
        <ZText variant="heading">{query ? 'Resultados' : 'Personas'}</ZText>
      </View>

      {loading ? (
        <ActivityIndicator color={colors.text} style={styles.loader} />
      ) : (
        <FlatList
          data={users}
          keyExtractor={(u) => u.id}
          renderItem={({ item }) => (
            <UserRow user={item} onPress={() => open(item)} actionLabel={opening === item.id ? '…' : 'Enviar'} onAction={() => open(item)} />
          )}
          ListEmptyComponent={
            <EmptyState
              icon={query ? 'search-outline' : 'people-outline'}
              title={query ? 'Sin resultados' : 'Todavía no hay sugerencias'}
              message={query ? `No encontramos usuarios para "${query}".` : 'Busca por nombre o @usuario para escribirle a alguien.'}
            />
          }
          keyboardShouldPersistTaps="handled"
        />
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  pad: { paddingHorizontal: spacing.lg, paddingBottom: spacing.md },
  loader: { marginTop: spacing.xl },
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
    borderColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  groupText: { flex: 1, marginLeft: spacing.md },
  sectionHeader: { paddingHorizontal: spacing.lg, paddingTop: spacing.lg, paddingBottom: spacing.sm },
});
