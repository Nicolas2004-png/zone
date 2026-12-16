// Usuarios bloqueados: lista real y desbloquear.
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, FlatList, StyleSheet } from 'react-native';
import { router } from 'expo-router';
import { EmptyState, Header, Screen, UserRow } from '@/components';
import { followService, type PersonItem } from '@/services/followService';
import { colors, spacing } from '@/theme';
import { ZAlert } from '@/components/ZAlert';
import { useT } from '@/i18n/useT';

export default function BlockedScreen() {
  const t = useT();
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
    ZAlert.alert(t('¿Desbloquear a @{username}?', { username: person.username }), t('Podrá volver a ver tu perfil. Los seguimientos anteriores no se restauran.'), [
      { text: t('Cancelar'), style: 'cancel' },
      {
        text: t('Desbloquear'),
        onPress: async () => {
          const r = await followService.unblock(person.id);
          if (!r.ok) return ZAlert.alert(t('No se pudo desbloquear'), t(r.error));
          setBlocked((list) => list.filter((p) => p.id !== person.id));
        },
      },
    ]);

  return (
    <Screen>
      <Header title={t('Bloqueados')} />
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
              actionLabel={t('Desbloquear')}
              onAction={() => unblock(item)}
            />
          )}
          ListEmptyComponent={
            <EmptyState
              icon="ban-outline"
              title={t('No has bloqueado a nadie')}
              message={t('Las personas bloqueadas no pueden ver tu perfil, seguirte ni enviarte mensajes.')}
            />
          }
        />
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({ loader: { marginTop: spacing.xxl } });
