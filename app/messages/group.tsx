// Crear grupo: nombre + personas (hasta 49, contigo son 50).
import { useEffect, useState } from 'react';
import { ActivityIndicator, FlatList, ScrollView, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { Chip, EmptyState, FormNotice, Header, Screen, SearchBar, UserRow, ZButton, ZInput } from '@/components';
import { useT } from '@/i18n/useT';
import { useAuth } from '@/context/AuthContext';
import { messageService } from '@/services/messageService';
import { profileService, type PersonResult } from '@/services/profileService';
import { colors, spacing } from '@/theme';

const MAX_MEMBERS = 49;

export default function NewGroupScreen() {
  const t = useT();
  const { user } = useAuth();
  const [name, setName] = useState('');
  const [query, setQuery] = useState('');
  const [users, setUsers] = useState<PersonResult[]>([]);
  const [selected, setSelected] = useState<PersonResult[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string>();

  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    setLoading(true);
    const timer = setTimeout(async () => {
      const list = query.trim() ? await profileService.search(query) : await profileService.contacts(user.id);
      if (cancelled) return;
      setUsers(list.filter((p) => p.id !== user.id));
      setLoading(false);
    }, query.trim() ? 400 : 0);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [query, user]);

  const isSelected = (id: string) => selected.some((p) => p.id === id);
  const toggle = (p: PersonResult) => {
    setNotice(undefined);
    if (isSelected(p.id)) return setSelected((s) => s.filter((x) => x.id !== p.id));
    if (selected.length >= MAX_MEMBERS) return setNotice(t('Un grupo admite como máximo 50 personas.'));
    setSelected((s) => [...s, p]);
  };

  const create = async () => {
    setNotice(undefined);
    if (!name.trim()) return setNotice(t('Ponle un nombre al grupo.'));
    if (selected.length === 0) return setNotice(t('Añade al menos una persona.'));
    setBusy(true);
    const r = await messageService.createGroup(name.trim(), selected.map((p) => p.id));
    setBusy(false);
    if (!r.ok) return setNotice(r.error);
    router.replace(`/chat/${r.data}`);
  };

  return (
    <Screen padded={false}>
      <View style={styles.pad}>
        <Header title={t('Nuevo grupo')} />
        <ZInput icon="people-outline" placeholder={t('Nombre del grupo')} value={name} onChangeText={setName} maxLength={50} />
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
        <ZButton
          title={selected.length ? t('Crear grupo ({n})', { n: selected.length + 1 }) : t('Crear grupo')}
          onPress={create}
          loading={busy}
        />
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
