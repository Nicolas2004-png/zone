// Añadir personas a un grupo existente (solo administradores).
import { useEffect, useState } from 'react';
import { ActivityIndicator, FlatList, ScrollView, StyleSheet, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Chip, EmptyState, FormNotice, Header, Screen, SearchBar, UserRow, ZButton } from '@/components';
import { useT } from '@/i18n/useT';
import { useAuth } from '@/context/AuthContext';
import { messageService } from '@/services/messageService';
import { profileService, type PersonResult } from '@/services/profileService';
import { colors, spacing } from '@/theme';

export default function AddMembersScreen() {
  const t = useT();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { user } = useAuth();
  const [query, setQuery] = useState('');
  const [users, setUsers] = useState<PersonResult[]>([]);
  const [selected, setSelected] = useState<PersonResult[]>([]);
  const [existing, setExisting] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string>();

  useEffect(() => {
    if (!id) return;
    void messageService.getChatInfo(id).then((r) => {
      if (r.ok) setExisting(new Set(r.data.members.map((m) => m.user_id)));
    });
  }, [id]);

  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    setLoading(true);
    const timer = setTimeout(async () => {
      const list = query.trim() ? await profileService.search(query) : await profileService.contacts(user.id);
      if (cancelled) return;
      setUsers(list.filter((p) => p.id !== user.id && !existing.has(p.id)));
      setLoading(false);
    }, query.trim() ? 400 : 0);
    return () => { cancelled = true; clearTimeout(timer); };
  }, [query, user, existing]);

  const isSelected = (pid: string) => selected.some((p) => p.id === pid);
  const toggle = (p: PersonResult) =>
    setSelected((s) => (isSelected(p.id) ? s.filter((x) => x.id !== p.id) : [...s, p]));

  const add = async () => {
    if (!id || selected.length === 0) return;
    setNotice(undefined);
    setBusy(true);
    const r = await messageService.addMembers(id, selected.map((p) => p.id));
    setBusy(false);
    if (!r.ok) return setNotice(r.error);
    router.back();
  };

  return (
    <Screen padded={false}>
      <View style={styles.pad}>
        <Header title={t('Añadir personas')} />
        {selected.length > 0 && (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chips}>
            {selected.map((p) => (
              <Chip key={p.id} label={`@${p.username}  ✕`} selected onPress={() => toggle(p)} />
            ))}
          </ScrollView>
        )}
        <SearchBar placeholder={t('Buscar personas...')} value={query} onChangeText={setQuery} onClear={() => setQuery('')} />
      </View>
      {loading ? (
        <ActivityIndicator color={colors.text} style={styles.loader} />
      ) : (
        <FlatList
          data={users}
          keyExtractor={(u) => u.id}
          keyboardShouldPersistTaps="handled"
          renderItem={({ item }) => (
            <UserRow
              user={item}
              onPress={() => toggle(item)}
              actionLabel={isSelected(item.id) ? t('Quitar') : t('Añadir')}
              actionVariant={isSelected(item.id) ? 'outline' : 'primary'}
              onAction={() => toggle(item)}
            />
          )}
          ListEmptyComponent={<EmptyState icon="search-outline" title={t('Sin resultados')} message={t('Prueba con otro nombre.')} />}
        />
      )}
      <View style={styles.footer}>
        {!!notice && <FormNotice message={notice} />}
        <ZButton title={selected.length ? t('Añadir ({n})', { n: selected.length }) : t('Añadir')} onPress={add} loading={busy} disabled={selected.length === 0} />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  pad: { paddingHorizontal: spacing.lg, paddingBottom: spacing.md },
  chips: { flexGrow: 0, marginVertical: spacing.md },
  loader: { marginTop: spacing.xl },
  footer: { padding: spacing.lg, gap: spacing.sm, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.divider },
});
