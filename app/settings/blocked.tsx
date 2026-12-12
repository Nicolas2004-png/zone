// Usuarios bloqueados: lista real y desbloquear.
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, FlatList, StyleSheet } from 'react-native';
import { router } from 'expo-router';
import { EmptyState, Header, Screen, UserRow } from '@/components';
import { followService, type PersonItem } from '@/services/followService';
import { colors, spacing } from '@/theme';
import { ZAlert } from '@/components/ZAlert';

export default function BlockedScreen() {
  const [blocked, setBlocked] = useState<PersonItem[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setBlocked(await followService.listBlocked());
    setLoading(false);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const unblock = (person: PersonItem) =>
    ZAlert.alert(`¿Desbloquear a @${person.username}?`, 'Podrá volver a ver tu perfil. Los seguimientos anteriores no se restauran.', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Desbloquear',
        onPress: async () => {
          const r = await followService.unblock(person.id);
          if (!r.ok) return ZAlert.alert('No se pudo desbloquear', r.error);
          setBlocked((list) => list.filter((p) => p.id !== person.id));
        },
      },
    ]);

  return (
    <Screen>
      <Header title="Bloqueados" />
      {loading ? (
        <ActivityIndicator color={colors.text} style={styles.loader} />
      ) : (
        <FlatList
          data={blocked}
          keyExtractor={(u) => u.id}
          renderItem={({ item }) => (
            <UserRow
              user={item}
              onPress={() => router.push(`/user/${item.username}`)}
              actionLabel="Desbloquear"
              onAction={() => unblock(item)}
            />
          )}
          ListEmptyComponent={
            <EmptyState
              icon="ban-outline"
              title="No has bloqueado a nadie"
              message="Las personas bloqueadas no pueden ver tu perfil, seguirte ni enviarte mensajes."
            />
          }
        />
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({ loader: { marginTop: spacing.xxl } });
