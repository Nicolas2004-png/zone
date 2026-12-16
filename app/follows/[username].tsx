// Seguidores / Seguidos de un usuario, con buscador, paginación y seguir/dejar de seguir.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, FlatList, StyleSheet, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { EmptyState, Header, Screen, SearchBar, SegmentedTabs, UserRow } from '@/components';
import { useAuth } from '@/context/AuthContext';
import { followService, type PersonItem } from '@/services/followService';
import { profileService } from '@/services/profileService';
import { colors, spacing } from '@/theme';
import { ZAlert } from '@/components/ZAlert';
import { useT } from '@/i18n/useT';

type Tab = 'followers' | 'following';

export default function FollowsScreen() {
  const t = useT();
  const params = useLocalSearchParams<{ username: string; tab?: Tab }>();
  const { user } = useAuth();
  const [tab, setTab] = useState<Tab>(params.tab === 'following' ? 'following' : 'followers');
  const [query, setQuery] = useState('');
  const [ownerId, setOwnerId] = useState<string>();
  const [items, setItems] = useState<PersonItem[]>([]);
  const [mine, setMine] = useState<Set<string>>(new Set()); // a quién sigo yo
  const [loading, setLoading] = useState(true);
  const [ended, setEnded] = useState(false);
  const [denied, setDenied] = useState(false);
  const requestId = useRef(0);
  const busy = useRef(false);

  // Quién es el dueño de la lista
  useEffect(() => {
    if (!params.username) return;
    profileService.getByUsername(params.username).then((p) => {
      if (p) setOwnerId(p.id);
      else setDenied(true);
    });
  }, [params.username]);

  const fetchPage = useCallback(
    async (before?: string) => {
      if (!ownerId) return [] as PersonItem[];
      return tab === 'followers' ? followService.listFollowers(ownerId, before) : followService.listFollowing(ownerId, before);
    },
    [ownerId, tab],
  );

  const refreshMine = useCallback(
    async (people: PersonItem[]) => {
      if (!user) return;
      const set = await followService.getFollowingIds(user.id, people.map((p) => p.id));
      setMine((old) => new Set([...old, ...set]));
    },
    [user],
  );

  useEffect(() => {
    if (!ownerId) return;
    const id = ++requestId.current;
    setLoading(true);
    setItems([]);
    setEnded(false);
    fetchPage().then(async (page) => {
      if (id !== requestId.current) return;
      setItems(page);
      setEnded(page.length === 0);
      await refreshMine(page);
      if (id === requestId.current) setLoading(false);
    });
  }, [ownerId, tab, fetchPage, refreshMine]);

  const loadMore = async () => {
    if (busy.current || ended || loading || !items.length) return;
    busy.current = true;
    const page = await fetchPage(items[items.length - 1].followedAt);
    setItems((old) => {
      const seen = new Set(old.map((p) => p.id));
      return [...old, ...page.filter((p) => !seen.has(p.id))];
    });
    if (page.length === 0) setEnded(true);
    await refreshMine(page);
    busy.current = false;
  };

  const toggle = (person: PersonItem) => {
    const following = mine.has(person.id);
    const apply = (on: boolean) =>
      setMine((s) => {
        const n = new Set(s);
        if (on) n.add(person.id);
        else n.delete(person.id);
        return n;
      });
    const run = async () => {
      const r = following ? await followService.unfollow(person.id) : await followService.follow(person.id);
      if (!r.ok) return ZAlert.alert(t('No se pudo completar'), r.error);
      // Cuenta privada: queda "solicitado", no "siguiendo"
      if (!following && 'state' in r && r.state === 'requested') {
        ZAlert.alert(t('Solicitud enviada'), t('@{username} debe aceptar tu solicitud.', { username: person.username }));
        return;
      }
      apply(!following);
    };
    if (following) {
      ZAlert.alert(t('¿Dejar de seguir a @{username}?', { username: person.username }), undefined, [
        { text: t('Cancelar'), style: 'cancel' },
        { text: t('Dejar de seguir'), style: 'destructive', onPress: run },
      ]);
    } else void run();
  };

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase().replace(/^@/, '');
    if (!q) return items;
    return items.filter((p) => p.username.includes(q) || p.display_name.toLowerCase().includes(q));
  }, [items, query]);

  return (
    <Screen padded={false}>
      <View style={styles.pad}>
        <Header title={`@${params.username}`} />
      </View>
      <SegmentedTabs
        tabs={[
          { key: 'followers', label: t('Seguidores') },
          { key: 'following', label: t('Siguiendo') },
        ]}
        active={tab}
        onChange={setTab}
      />
      <View style={[styles.pad, styles.search]}>
        <SearchBar placeholder={t('Buscar en esta lista...')} value={query} onChangeText={setQuery} onClear={() => setQuery('')} />
      </View>
      {loading && !denied ? (
        <ActivityIndicator color={colors.text} style={styles.loader} />
      ) : (
        <FlatList
          data={visible}
          keyExtractor={(u) => u.id}
          onEndReached={loadMore}
          onEndReachedThreshold={0.6}
          keyboardShouldPersistTaps="handled"
          renderItem={({ item }) => (
            <UserRow
              user={item}
              onPress={() => router.push(`/user/${item.username}`)}
              actionLabel={item.id === user?.id ? undefined : mine.has(item.id) ? t('Siguiendo') : t('Seguir')}
              actionVariant={mine.has(item.id) ? 'outline' : 'primary'}
              onAction={() => toggle(item)}
            />
          )}
          ListEmptyComponent={
            denied ? (
              <EmptyState icon="person-outline" title={t('Usuario no disponible')} />
            ) : query ? (
              <EmptyState icon="search-outline" title={t('Sin resultados')} message={t('Prueba con otro nombre.')} />
            ) : (
              <EmptyState
                icon="people-outline"
                title={tab === 'followers' ? t('Sin seguidores todavía') : t('No sigue a nadie todavía')}
                message={t('Si la cuenta es privada, solo la ven quienes la siguen.')}
              />
            )
          }
        />
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  pad: { paddingHorizontal: spacing.lg },
  search: { paddingVertical: spacing.md },
  loader: { marginTop: spacing.xxl },
});
