// Solicitudes de seguimiento recibidas (cuentas privadas): aceptar o rechazar.
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, FlatList, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { EmptyState, Header, Screen, UserRow, ZButton } from '@/components';
import { followService, type PersonItem } from '@/services/followService';
import { colors, spacing } from '@/theme';
import { ZAlert } from '@/components/ZAlert';
import { useT } from '@/i18n/useT';

export default function RequestsScreen() {
  const t = useT();
  const [requests, setRequests] = useState<PersonItem[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setRequests(await followService.listIncomingRequests());
    setLoading(false);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const respond = async (person: PersonItem, accept: boolean) => {
    const r = await followService.respondToRequest(person.id, accept);
    if (!r.ok) return ZAlert.alert(t('No se pudo completar'), t(r.error));
    setRequests((list) => list.filter((p) => p.id !== person.id));
  };

  return (
    <Screen>
      <Header title={t('Solicitudes de seguimiento')} />
      {loading ? (
        <ActivityIndicator color={colors.text} style={styles.loader} />
      ) : (
        <FlatList
          data={requests}
          keyExtractor={(u) => u.id}
          renderItem={({ item }) => (
            <View>
              <UserRow user={item} onPress={() => router.push(`/user/${item.username}`)} actionLabel={t('Aceptar')} actionVariant="primary" onAction={() => respond(item, true)} />
              <View style={styles.reject}>
                <ZButton title={t('Rechazar')} variant="ghost" small onPress={() => respond(item, false)} />
              </View>
            </View>
          )}
          ListEmptyComponent={
            <EmptyState
              icon="person-add-outline"
              title={t('Sin solicitudes')}
              message={t('Cuando tu cuenta es privada, las personas que quieran seguirte aparecerán aquí.')}
            />
          }
        />
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  loader: { marginTop: spacing.xxl },
  reject: { alignItems: 'flex-end', marginTop: -spacing.sm, marginBottom: spacing.sm },
});
