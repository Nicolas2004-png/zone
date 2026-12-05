// Usuarios bloqueados. FASE 11: lista real (tabla blocks) y desbloquear.
import { FlatList } from 'react-native';
import { EmptyState, Header, Screen, UserRow } from '@/components';
import type { Profile } from '@/types';

type UserItem = Pick<Profile, 'id' | 'username' | 'display_name' | 'photo_url' | 'is_verified'>;

export default function BlockedScreen() {
  // FASE 11: const { blocked, unblock } = useBlockedUsers();
  const blocked: UserItem[] = [];
  return (
    <Screen>
      <Header title="Bloqueados" />
      <FlatList
        data={blocked}
        keyExtractor={(u) => u.id}
        renderItem={({ item }) => <UserRow user={item} actionLabel="Desbloquear" />}
        ListEmptyComponent={
          <EmptyState
            icon="ban-outline"
            title="No has bloqueado a nadie"
            message="Las personas bloqueadas no pueden ver tu perfil, seguirte ni enviarte mensajes."
          />
        }
      />
    </Screen>
  );
}
