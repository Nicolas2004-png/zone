// Información del chat: silenciar y, en grupos, nombre, miembros, administradores y salir.
import { useCallback, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, View } from 'react-native';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import {
  Avatar, EmptyState, FormNotice, Header, IconButton, Screen, SettingsRow, SettingsSection, ToggleRow, UserRow, ZButton, ZInput, ZText,
} from '@/components';
import { useT } from '@/i18n/useT';
import { useAuth } from '@/context/AuthContext';
import { messageService, type ChatInfo } from '@/services/messageService';
import { colors, spacing } from '@/theme';
import { liveOnline } from '@/utils/format';
import { ZAlert } from '@/components/ZAlert';

export default function ChatInfoScreen() {
  const t = useT();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { user } = useAuth();
  const me = user?.id;
  const [info, setInfo] = useState<ChatInfo | null>(null);
  const [state, setState] = useState<'loading' | 'ready' | 'error'>('loading');
  const [notice, setNotice] = useState<string>();
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    if (!id) return;
    const r = await messageService.getChatInfo(id);
    if (!r.ok) return setState('error');
    setInfo(r.data);
    setState('ready');
  }, [id]);

  // Se recarga al volver (por ejemplo, después de añadir personas)
  useFocusEffect(useCallback(() => { void load(); }, [load]));

  if (state !== 'ready' || !info || !me || !id) {
    return (
      <Screen>
        <Header title={t('Información')} />
        {state === 'error' ? (
          <EmptyState icon="alert-circle-outline" title={t('No se pudo cargar')} message={t('Revisa tu conexión e inténtalo de nuevo.')} actionLabel={t('Volver')} onAction={() => router.back()} />
        ) : (
          <ActivityIndicator color={colors.text} style={styles.loader} />
        )}
      </Screen>
    );
  }

  const isGroup = info.type === 'group';
  const mine = info.members.find((m) => m.user_id === me);
  const amAdmin = mine?.role === 'admin';
  const other = !isGroup ? info.members.find((m) => m.user_id !== me) : undefined;

  const run = async (fn: () => Promise<{ ok: boolean; error?: string }>) => {
    setNotice(undefined);
    setBusy(true);
    const r = await fn();
    setBusy(false);
    if (!r.ok) setNotice(r.error);
    else await load();
    return r.ok;
  };

  const toggleMute = (v: boolean) => {
    setInfo({ ...info, members: info.members.map((m) => (m.user_id === me ? { ...m, muted: v } : m)) }); // al instante
    void run(() => messageService.setMuted(id, me, v)).then((ok) => { if (!ok) void load(); });
  };

  const saveName = async () => {
    if (!name.trim()) return setNotice(t('El nombre no puede estar vacío.'));
    const ok = await run(() => messageService.renameGroup(id, name.trim()));
    if (ok) setEditing(false);
  };

  const memberMenu = (userId: string, label: string, isAdmin: boolean) => {
    if (!amAdmin || userId === me) return;
    ZAlert.alert(label, undefined, [
      isAdmin
        ? { text: t('Quitar como administrador'), onPress: () => void run(() => messageService.setAdmin(id, userId, false)) }
        : { text: t('Hacer administrador'), onPress: () => void run(() => messageService.setAdmin(id, userId, true)) },
      ...(!isAdmin
        ? [{
            text: t('Quitar del grupo'),
            style: 'destructive' as const,
            onPress: () =>
              ZAlert.alert(t('¿Quitar a {name}?', { name: label }), undefined, [
                { text: t('Cancelar'), style: 'cancel' },
                { text: t('Quitar'), style: 'destructive', onPress: () => void run(() => messageService.removeMember(id, userId)) },
              ]),
          }]
        : []),
      { text: t('Ver perfil'), onPress: () => { const m = info.members.find((x) => x.user_id === userId); if (m?.profile) router.push(`/user/${m.profile.username}`); } },
      { text: t('Cancelar'), style: 'cancel' },
    ]);
  };

  const leave = () =>
    ZAlert.alert(isGroup ? t('¿Salir del grupo?') : t('¿Eliminar este chat?'), isGroup ? undefined : t('Dejarás de ver esta conversación.'), [
      { text: t('Cancelar'), style: 'cancel' },
      {
        text: isGroup ? t('Salir') : t('Eliminar'),
        style: 'destructive',
        onPress: async () => {
          const r = await messageService.leave(id);
          if (!r.ok) return setNotice(r.error);
          router.dismissAll();
          router.replace('/messages');
        },
      },
    ]);

  return (
    <Screen padded={false}>
      <View style={styles.pad}>
        <Header title={isGroup ? t('Información del grupo') : t('Información del chat')} />
      </View>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.body}>
        <View style={styles.top}>
          {isGroup ? (
            <View style={styles.groupIcon}>
              <Ionicons name="people" size={40} color={colors.accent} />
            </View>
          ) : (
            <Avatar uri={other?.profile?.photo_url} size={96} online={liveOnline(!!other?.profile?.is_online, other?.profile?.last_seen)} />
          )}
          {editing ? (
            <View style={styles.edit}>
              <ZInput icon="people-outline" value={name} onChangeText={setName} maxLength={50} placeholder={t('Nombre del grupo')} />
              <View style={styles.editButtons}>
                <ZButton title={t('Cancelar')} variant="outline" small onPress={() => setEditing(false)} />
                <ZButton title={t('Guardar')} small loading={busy} onPress={saveName} />
              </View>
            </View>
          ) : (
            <View style={styles.nameRow}>
              <ZText variant="title" center numberOfLines={2} style={styles.nameText}>
                {isGroup ? info.name : other?.profile?.display_name || other?.profile?.username}
              </ZText>
              {isGroup && amAdmin && (
                <IconButton name="create-outline" size={20} label={t('Cambiar nombre')} onPress={() => { setName(info.name ?? ''); setEditing(true); }} />
              )}
            </View>
          )}
          {!isGroup && !!other?.profile && (
            <ZText color="textSecondary">@{other.profile.username}</ZText>
          )}
          {isGroup && <ZText color="textSecondary">{t('{n} miembros', { n: info.members.length })}</ZText>}
        </View>

        {!!notice && <View style={styles.pad}><FormNotice message={notice} /></View>}

        <View style={styles.pad}>
          <SettingsSection>
            <ToggleRow
              label={t('Silenciar notificaciones')}
              description={t('No recibirás avisos de este chat. Los mensajes siguen llegando.')}
              value={!!mine?.muted}
              onChange={toggleMute}
            />
            {!isGroup && !!other?.profile && (
              <SettingsRow icon="person-outline" label={t('Ver perfil')} onPress={() => router.push(`/user/${other.profile!.username}`)} />
            )}
            <SettingsRow icon="flag-outline" label={t('Reportar')} onPress={() => router.push(`/report?type=conversation&id=${id}`)} />
          </SettingsSection>
        </View>

        {isGroup && (
          <>
            <View style={styles.pad}>
              <SettingsSection title={t('Miembros ({n})', { n: info.members.length })}>
                {amAdmin && (
                  <SettingsRow icon="person-add-outline" label={t('Añadir personas')} onPress={() => router.push(`/messages/add?id=${id}`)} />
                )}
              </SettingsSection>
            </View>
            {[...info.members]
              .sort((a, b) => (a.role === b.role ? 0 : a.role === 'admin' ? -1 : 1))
              .filter((m) => !!m.profile)
              .map((m) => (
                <UserRow
                  key={m.user_id}
                  user={m.profile!}
                  onPress={() => (m.user_id === me ? undefined : memberMenu(m.user_id, m.profile!.display_name || m.profile!.username, m.role === 'admin'))}
                  actionLabel={m.role === 'admin' ? t('Admin') : m.user_id === me ? t('Tú') : undefined}
                  actionVariant="outline"
                />
              ))}
            {amAdmin && (
              <ZText variant="caption" color="textMuted" center style={styles.hint}>
                {t('Toca a un miembro para hacerlo administrador o quitarlo del grupo.')}
              </ZText>
            )}
          </>
        )}

        <View style={styles.pad}>
          <SettingsSection>
            <SettingsRow icon="exit-outline" label={isGroup ? t('Salir del grupo') : t('Eliminar chat')} danger chevron={false} onPress={leave} />
          </SettingsSection>
        </View>
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  pad: { paddingHorizontal: spacing.lg },
  loader: { marginTop: spacing.xl },
  body: { paddingBottom: spacing.xxl },
  top: { alignItems: 'center', paddingVertical: spacing.lg, paddingHorizontal: spacing.lg, gap: spacing.xs },
  groupIcon: {
    width: 96, height: 96, borderRadius: 48, borderWidth: 2, borderColor: colors.accent, alignItems: 'center', justifyContent: 'center',
  },
  nameRow: { flexDirection: 'row', alignItems: 'center', marginTop: spacing.md },
  nameText: { flexShrink: 1 },
  edit: { width: '100%', marginTop: spacing.md },
  editButtons: { flexDirection: 'row', justifyContent: 'flex-end', gap: spacing.sm, marginTop: spacing.sm },
  hint: { marginTop: spacing.sm, paddingHorizontal: spacing.lg },
});
