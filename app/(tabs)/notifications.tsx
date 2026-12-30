// Notificaciones: seguidores, solicitudes, me gusta, comentarios y mensajes.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, RefreshControl, StyleSheet, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Avatar, EmptyState, Header, IconButton, Screen, ZButton, ZText } from '@/components';
import { ZAlert } from '@/components/ZAlert';
import { useAuth } from '@/context/AuthContext';
import { useNotifications } from '@/hooks/useNotifications';
import { followService } from '@/services/followService';
import { notificationService, type NotificationItem } from '@/services/notificationService';
import type { NotificationType } from '@/types';
import { colors, fonts, spacing } from '@/theme';
import { timeAgo } from '@/utils/format';
import { useT } from '@/i18n/useT';

type Row = { kind: 'title'; key: string; label: string } | { kind: 'item'; item: NotificationItem };

const TEXT: Record<NotificationType, string> = {
  follow: 'empezó a seguirte.',
  follow_request: 'quiere seguirte.',
  like: 'le dio me gusta a tu publicación.',
  comment: 'comentó tu publicación.',
  message: 'te envió un mensaje.',
  mention: 'te mencionó.',
  verified: 'verificó tu cuenta. ¡Ahora tienes la Z azul!',
  verification_rejected: 'revisó tu solicitud de verificación y no pudo aprobarla.',
};

const ICON: Record<NotificationType, keyof typeof Ionicons.glyphMap> = {
  follow: 'person-add',
  follow_request: 'person-add-outline',
  like: 'heart',
  comment: 'chatbubble',
  message: 'paper-plane',
  mention: 'at',
  verified: 'checkmark',
  verification_rejected: 'close',
};

const isSystem = (type: NotificationType) => type === 'verified' || type === 'verification_rejected';

export default function NotificationsScreen() {
  const t = useT();
  const { user } = useAuth();
  const n = useNotifications(user?.id);

  // Al abrir esta pantalla las notificaciones nuevas se marcan como leídas solas (tras un par de segundos,
  // para alcanzar a ver cuáles eran nuevas) y también al salir. Ya no hace falta tocar el chulito.
  const [focused, setFocused] = useState(false);
  useFocusEffect(
    useCallback(() => {
      setFocused(true);
      return () => setFocused(false);
    }, []),
  );
  const markAll = useRef(n.markAllRead);
  markAll.current = n.markAllRead;
  useEffect(() => {
    if (!focused || n.loading || n.unread === 0) return;
    const id = setTimeout(() => markAll.current(), 2500);
    return () => clearTimeout(id);
  }, [focused, n.loading, n.unread]);
  useEffect(() => {
    if (!focused) return;
    return () => void notificationService.markAllRead();
  }, [focused]);

  const rows = useMemo<Row[]>(() => {
    const fresh = n.items.filter((x) => !x.is_read);
    const old = n.items.filter((x) => x.is_read);
    const out: Row[] = [];
    if (fresh.length) out.push({ kind: 'title', key: 't-new', label: t('Nuevas') }, ...fresh.map((item) => ({ kind: 'item' as const, item })));
    if (old.length) out.push({ kind: 'title', key: 't-old', label: t('Anteriores') }, ...old.map((item) => ({ kind: 'item' as const, item })));
    return out;
  }, [n.items, t]);

  const open = useCallback(
    (x: NotificationItem) => {
      if (!x.is_read) n.markRead(x.id);
      if (isSystem(x.type)) router.push('/settings/verification');
      else if ((x.type === 'like' || x.type === 'comment' || x.type === 'mention') && x.reference_id) router.push(`/post/${x.reference_id}`);
      else if (x.type === 'message' && x.reference_id) router.push(`/chat/${x.reference_id}`);
      else if (x.sender) router.push(`/user/${x.sender.username}`);
    },
    [n],
  );

  const respond = async (x: NotificationItem, accept: boolean) => {
    if (!x.sender_id) return;
    const r = await followService.respondToRequest(x.sender_id, accept);
    if (!r.ok) return ZAlert.alert(t('No se pudo completar'), r.error);
    n.drop(x.id);
  };

  const menu = (x: NotificationItem) =>
    ZAlert.alert(t('Notificación'), undefined, [
      { text: t('Eliminar'), style: 'destructive', onPress: () => n.remove(x.id) },
      { text: t('Cancelar'), style: 'cancel' },
    ]);

  return (
    <Screen padded={false}>
      <View style={styles.pad}>
        <Header
          back={false}
          title={t('Notificaciones')}
          right={n.unread > 0 ? <IconButton name="checkmark-done" label={t('Marcar todo como leído')} onPress={n.markAllRead} /> : undefined}
        />
      </View>

      {n.loading ? (
        <ActivityIndicator color={colors.text} style={styles.loader} />
      ) : n.error ? (
        <EmptyState icon="alert-circle-outline" title={t('No se pudo cargar')} message={n.error} actionLabel={t('Reintentar')} onAction={() => void n.reload()} />
      ) : (
        <FlatList
          data={rows}
          keyExtractor={(r) => (r.kind === 'title' ? r.key : r.item.id)}
          onEndReached={n.loadMore}
          onEndReachedThreshold={0.5}
          refreshControl={<RefreshControl refreshing={false} onRefresh={() => void n.reload(true)} tintColor={colors.accent} />}
          renderItem={({ item: r }) => {
            if (r.kind === 'title') {
              return (
                <ZText variant="caption" color="textSecondary" style={styles.sectionTitle}>
                  {r.label.toUpperCase()}
                </ZText>
              );
            }
            const x = r.item;
            const system = isSystem(x.type);
            const name = system ? 'ZONE' : x.sender?.display_name || x.sender?.username || t('Alguien');
            return (
              <Pressable
                onPress={() => open(x)}
                onLongPress={() => menu(x)}
                delayLongPress={300}
                style={({ pressed }) => [styles.row, !x.is_read && styles.unread, pressed && { opacity: 0.7 }]}
                accessibilityRole="button"
              >
                <View>
                  {system ? (
                    <View style={styles.systemAvatar}>
                      <ZText style={[styles.systemZ, { color: x.type === 'verified' ? colors.verified : colors.textSecondary }]}>Z</ZText>
                    </View>
                  ) : (
                    <Avatar uri={x.sender?.photo_url} size={48} />
                  )}
                  <View style={styles.kind}>
                    <Ionicons name={ICON[x.type]} size={11} color={colors.onAccent} />
                  </View>
                </View>
                <View style={styles.body}>
                  <ZText numberOfLines={3}>
                    <ZText variant="bodyStrong">{name}</ZText> {t(TEXT[x.type])}
                  </ZText>
                  <ZText variant="caption" color="textSecondary">
                    {timeAgo(x.created_at)}
                  </ZText>
                  {x.type === 'follow_request' && (
                    <View style={styles.actions}>
                      <ZButton title={t('Aceptar')} small onPress={() => void respond(x, true)} />
                      <ZButton title={t('Rechazar')} small variant="outline" onPress={() => void respond(x, false)} />
                    </View>
                  )}
                </View>
                {!x.is_read && <View style={styles.dot} />}
              </Pressable>
            );
          }}
          ListEmptyComponent={
            <EmptyState
              icon="notifications-outline"
              title={t('Todo al día')}
              message={t('Aquí verás cuando alguien te siga, le guste o comente tus publicaciones, o te escriba.')}
            />
          }
        />
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  pad: { paddingHorizontal: spacing.lg },
  loader: { marginTop: spacing.xxl },
  sectionTitle: { paddingHorizontal: spacing.lg, paddingTop: spacing.lg, paddingBottom: spacing.sm },
  row: { flexDirection: 'row', alignItems: 'flex-start', paddingHorizontal: spacing.lg, paddingVertical: spacing.md },
  unread: { backgroundColor: colors.accentSoft },
  body: { flex: 1, marginLeft: spacing.md, gap: 2 },
  actions: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.sm },
  dot: { width: 10, height: 10, borderRadius: 5, backgroundColor: colors.accent, marginLeft: spacing.sm, marginTop: spacing.sm },
  systemAvatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  systemZ: { fontFamily: fonts.serifBold, fontSize: 24, lineHeight: 30, includeFontPadding: false },
  kind: {
    position: 'absolute',
    right: -4,
    bottom: -2,
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: colors.accent,
    borderWidth: 2,
    borderColor: colors.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
