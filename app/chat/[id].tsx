// Conversación (directa o de grupo): mensajes en tiempo real, "leído", "escribiendo…" y borrar mensajes propios.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, FlatList, Platform, Pressable, StyleSheet, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as ImagePicker from 'expo-image-picker';
import { Ionicons } from '@expo/vector-icons';
import {
  Avatar, ChatInput, DateSeparator, EmptyState, FormNotice, IconButton, ImageViewer, MediaViewer, MessageBubble, TypingIndicator, ZButton, ZText,
} from '@/components';
import { useT } from '@/i18n/useT';
import { tr } from '@/i18n';
import { useAuth } from '@/context/AuthContext';
import { messageService, type ChatInfo, type ChatMember } from '@/services/messageService';
import type { Message, MessageStatus } from '@/types';
import { colors, spacing } from '@/theme';
import { formatDayLabel, formatPresence, liveOnline } from '@/utils/format';
import { ZAlert } from '@/components/ZAlert';
import { KeyboardSafeView } from '@/components/KeyboardSafeView';

type Row = { kind: 'message'; message: Message } | { kind: 'day'; key: string; label: string };

const MAX_VIDEO_SECONDS = 30;
const MAX_VIDEO_BYTES = 50 * 1024 * 1024;
type MediaJob = { kind: 'image' | 'video' | 'audio'; uri: string; mimeType?: string };
const isLocal = (u: string) => /^(file|content|ph|assets-library):/.test(u);

const sameDay = (a: string, b: string) => new Date(a).toDateString() === new Date(b).toDateString();

export default function ChatScreen() {
  const t = useT();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { user } = useAuth();
  const me = user?.id;

  const [info, setInfo] = useState<ChatInfo | null>(null);
  const [state, setState] = useState<'loading' | 'ready' | 'error'>('loading');
  const [error, setError] = useState<string>();
  const [messages, setMessages] = useState<Message[]>([]); // más reciente primero
  const [reads, setReads] = useState<Record<string, string>>({}); // userId → leyó hasta
  const [failed, setFailed] = useState<Set<string>>(new Set());
  const [ended, setEnded] = useState(false);
  const [typingUser, setTypingUser] = useState<string>();
  const [notice, setNotice] = useState<string>();
  const [urls, setUrls] = useState<Record<string, string>>({}); // ruta en el bucket → enlace temporal
  const [viewer, setViewer] = useState<{ kind: 'image' | 'video'; uri: string } | null>(null);
  const jobs = useRef(new Map<string, MediaJob>()); // mensaje provisional → archivo (para reintentar)
  const resolving = useRef(new Set<string>());
  const channel = useRef<{ sendTyping: (u: string) => void; close: () => void } | undefined>(undefined);
  const typingTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const lastTypingSent = useRef(0);
  const loadingMore = useRef(false);

  const members = useMemo(() => new Map((info?.members ?? []).map((m) => [m.user_id, m])), [info]);
  const other: ChatMember | undefined = info?.type === 'direct' ? info.members.find((m) => m.user_id !== me) : undefined;
  const isGroup = info?.type === 'group';

  // ---- Carga inicial + tiempo real ----
  useEffect(() => {
    if (!id || !me) return;
    let cancelled = false;
    (async () => {
      const [i, m] = await Promise.all([messageService.getChatInfo(id), messageService.getMessages(id)]);
      if (cancelled) return;
      if (!i.ok || !m.ok) {
        setError(!i.ok ? i.error : !m.ok ? m.error : undefined);
        return setState('error');
      }
      setInfo(i.data);
      setReads(Object.fromEntries(i.data.members.map((x) => [x.user_id, x.receipt_at])));
      setMessages(m.data);
      setEnded(m.data.length === 0);
      setState('ready');
      void messageService.markRead(id);
    })();

    channel.current = messageService.openChat(id, {
      onMessage: (msg) => {
        setMessages((list) => {
          if (list.some((x) => x.id === msg.id)) return list;
          // Si es mío, quita el provisional que está esperando (mismo texto)
          let dropped = false;
          const rest = msg.sender_id === me
            ? list.filter((x) => {
                if (!dropped && x.id.startsWith('tmp-') && x.content === msg.content && x.message_type === msg.message_type) { dropped = true; return false; }
                return true;
              })
            : list;
          return [msg, ...rest].sort((a, b) => b.created_at.localeCompare(a.created_at));
        });
        if (msg.sender_id !== me) {
          setTypingUser(undefined);
          void messageService.markRead(id);
        }
      },
      onRead: (userId, at) => setReads((r) => ({ ...r, [userId]: at })),
      onTyping: (userId) => {
        if (userId === me) return;
        setTypingUser(userId);
        clearTimeout(typingTimer.current);
        typingTimer.current = setTimeout(() => setTypingUser(undefined), 3000);
      },
    });
    return () => {
      cancelled = true;
      clearTimeout(typingTimer.current);
      channel.current?.close();
      channel.current = undefined;
    };
  }, [id, me]);

  const loadOlder = useCallback(async () => {
    if (!id || loadingMore.current || ended || !messages.length) return;
    const oldest = [...messages].reverse().find((m) => !m.id.startsWith('tmp-'));
    if (!oldest) return;
    loadingMore.current = true;
    const r = await messageService.getMessages(id, oldest.created_at);
    if (r.ok) {
      setMessages((list) => {
        const seen = new Set(list.map((x) => x.id));
        return [...list, ...r.data.filter((x) => !seen.has(x.id))];
      });
      if (r.data.length === 0) setEnded(true);
    }
    loadingMore.current = false;
  }, [id, ended, messages]);

  // ---- Enviar ----
  const sendText = useCallback(
    async (content: string, retryId?: string) => {
      if (!id || !me) return;
      setNotice(undefined);
      const tempId = retryId ?? `tmp-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      const temp: Message = {
        id: tempId, conversation_id: id, sender_id: me, content, message_type: 'text', media_url: null,
        shared_post_id: null, reply_to_id: null, created_at: new Date().toISOString(), delivered_at: null, deleted_at: null,
      };
      if (retryId) setFailed((s) => { const n = new Set(s); n.delete(retryId); return n; });
      else setMessages((list) => [temp, ...list]);

      const r = await messageService.send(id, { content });
      if (!r.ok) {
        setFailed((s) => new Set(s).add(tempId));
        return setNotice(r.error);
      }
      // Reemplaza el provisional por el real (si el tiempo real ya lo trajo, solo se quita el provisional)
      setMessages((list) => {
        const without = list.filter((x) => x.id !== tempId);
        return without.some((x) => x.id === r.data.id)
          ? without
          : [r.data, ...without].sort((a, b) => b.created_at.localeCompare(a.created_at));
      });
    },
    [id, me],
  );

  // Los archivos del chat están en un bucket privado: se piden enlaces temporales para verlos
  useEffect(() => {
    for (const m of messages) {
      const path = m.media_url;
      if (!path || m.deleted_at || m.message_type === 'text' || isLocal(path)) continue;
      if (urls[path] || resolving.current.has(path)) continue;
      resolving.current.add(path);
      void messageService.getMediaUrl(path).then((u) => {
        resolving.current.delete(path);
        if (u) setUrls((prev) => ({ ...prev, [path]: u }));
      });
    }
  }, [messages, urls]);

  const mediaUriOf = (m: Message): string | null => {
    if (!m.media_url) return null;
    return isLocal(m.media_url) ? m.media_url : urls[m.media_url] ?? null;
  };

  const sendMedia = useCallback(
    async (job: MediaJob, retryId?: string) => {
      if (!id || !me) return;
      setNotice(undefined);
      const tempId = retryId ?? `tmp-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      jobs.current.set(tempId, job);
      if (retryId) setFailed((s) => { const n = new Set(s); n.delete(retryId); return n; });
      else {
        const temp: Message = {
          id: tempId, conversation_id: id, sender_id: me, content: null, message_type: job.kind, media_url: job.uri,
          shared_post_id: null, reply_to_id: null, created_at: new Date().toISOString(), delivered_at: null, deleted_at: null,
        };
        setMessages((list) => [temp, ...list]);
      }
      const r = await messageService.sendMedia(id, me, job);
      if (!r.ok) {
        setFailed((s) => new Set(s).add(tempId));
        return setNotice(r.error);
      }
      jobs.current.delete(tempId);
      // Reutiliza el archivo local para no pedir otra vez el enlace de lo que acabo de enviar
      if (r.data.media_url) setUrls((prev) => ({ ...prev, [r.data.media_url!]: job.uri }));
      setMessages((list) => {
        const without = list.filter((x) => x.id !== tempId);
        return without.some((x) => x.id === r.data.id)
          ? without
          : [r.data, ...without].sort((a, b) => b.created_at.localeCompare(a.created_at));
      });
    },
    [id, me],
  );

  const pickPhoto = async () => {
    const res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 1 });
    if (!res.canceled && res.assets[0]) void sendMedia({ kind: 'image', uri: res.assets[0].uri });
  };

  const pickVideo = async () => {
    const res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['videos'], quality: 1 });
    if (res.canceled || !res.assets[0]) return;
    const a = res.assets[0];
    if (a.duration && a.duration > MAX_VIDEO_SECONDS * 1000 + 500) {
      return setNotice(t('El video dura más de {n} segundos. Elige uno más corto.', { n: MAX_VIDEO_SECONDS }));
    }
    if (a.fileSize && a.fileSize > MAX_VIDEO_BYTES) {
      return setNotice(t('El video pesa más de 50 MB. Elige uno más corto.'));
    }
    void sendMedia({ kind: 'video', uri: a.uri, mimeType: a.mimeType });
  };

  const attachMenu = () =>
    ZAlert.alert(t('Enviar'), undefined, [
      { text: t('Foto'), onPress: () => void pickPhoto() },
      { text: t('Video (máx. 30 s)'), onPress: () => void pickVideo() },
      { text: t('Cancelar'), style: 'cancel' },
    ]);

  const onTyping = () => {
    if (!me || Date.now() - lastTypingSent.current < 2000) return;
    lastTypingSent.current = Date.now();
    channel.current?.sendTyping(me);
  };

  // ---- Mensajes: menú ----
  const messageMenu = (m: Message) => {
    if (m.sender_id !== me || m.deleted_at) return;
    if (failed.has(m.id)) {
      return ZAlert.alert(t('No se envió'), undefined, [
        {
          text: t('Reintentar'),
          onPress: () => {
            const job = jobs.current.get(m.id);
            if (job) void sendMedia(job, m.id);
            else void sendText(m.content ?? '', m.id);
          },
        },
        {
          text: t('Descartar'),
          style: 'destructive',
          onPress: () => {
            jobs.current.delete(m.id);
            setMessages((l) => l.filter((x) => x.id !== m.id));
            setFailed((s) => { const n = new Set(s); n.delete(m.id); return n; });
          },
        },
        { text: t('Cancelar'), style: 'cancel' },
      ]);
    }
    if (m.id.startsWith('tmp-')) return;
    ZAlert.alert(t('Mensaje'), undefined, [
      {
        text: t('Eliminar para todos'),
        style: 'destructive',
        onPress: async () => {
          const r = await messageService.deleteMessage(m.id);
          if (!r.ok) return ZAlert.alert(t('No se pudo eliminar'), r.error);
          setMessages((l) => l.map((x) => (x.id === m.id ? { ...x, deleted_at: new Date().toISOString(), content: null } : x)));
        },
      },
      { text: t('Cancelar'), style: 'cancel' },
    ]);
  };

  const chatMenu = () => {
    if (!id) return;
    ZAlert.alert(isGroup ? info?.name ?? t('Grupo') : `@${other?.profile?.username ?? ''}`, undefined, [
      { text: isGroup ? t('Información del grupo') : t('Información del chat'), onPress: () => router.push(`/messages/info?id=${id}`) },
      ...(!isGroup && other?.profile ? [{ text: t('Ver perfil'), onPress: () => router.push(`/user/${other.profile!.username}`) }] : []),
      { text: t('Reportar'), onPress: () => router.push(`/report?type=conversation&id=${id}`) },
      {
        text: isGroup ? t('Salir del grupo') : t('Eliminar chat'),
        style: 'destructive' as const,
        onPress: () =>
          ZAlert.alert(isGroup ? t('¿Salir del grupo?') : t('¿Eliminar este chat?'), isGroup ? undefined : t('Dejarás de ver esta conversación.'), [
            { text: t('Cancelar'), style: 'cancel' },
            {
              text: isGroup ? t('Salir') : t('Eliminar'),
              style: 'destructive',
              onPress: async () => {
                const r = await messageService.leave(id);
                if (!r.ok) return ZAlert.alert(t('No se pudo completar'), r.error);
                router.back();
              },
            },
          ]),
      },
      { text: t('Cancelar'), style: 'cancel' },
    ]);
  };

  // ---- Datos para pintar ----
  const statusOf = (m: Message): MessageStatus => {
    if (m.id.startsWith('tmp-')) return 'sending';
    const others = (info?.members ?? []).filter((x) => x.user_id !== me);
    if (others.length === 0) return 'sent';
    return others.every((o) => (reads[o.user_id] ?? '') >= m.created_at) ? 'read' : 'sent';
  };

  const rows = useMemo<Row[]>(() => {
    const out: Row[] = [];
    messages.forEach((m, i) => {
      out.push({ kind: 'message', message: m });
      const older = messages[i + 1];
      if (!older ? ended : !sameDay(older.created_at, m.created_at)) {
        out.push({ kind: 'day', key: `day-${m.created_at.slice(0, 10)}-${i}`, label: formatDayLabel(m.created_at) });
      }
    });
    return out;
  }, [messages, ended]);

  const title = isGroup ? info?.name ?? t('Grupo') : other?.profile?.display_name || other?.profile?.username || t('Conversación');
  const subtitle = typingUser
    ? t('escribiendo…')
    : isGroup
      ? t('{n} miembros', { n: info?.members.length ?? 0 })
      : other?.profile
        ? formatPresence(other.profile.is_online, other.profile.last_seen)
        : '';

  const header = (
    <View style={styles.header}>
      <Pressable onPress={() => router.back()} hitSlop={12} accessibilityLabel={t('Volver')}>
        <Ionicons name="chevron-back" size={26} color={colors.text} />
      </Pressable>
      <Pressable
        style={styles.person}
        accessibilityRole="button"
        onPress={() => router.push(`/messages/info?id=${id}`)}
      >
        {isGroup ? (
          <View style={styles.groupIcon}>
            <Ionicons name="people" size={22} color={colors.accent} />
          </View>
        ) : (
          <Avatar uri={other?.profile?.photo_url} size={44} online={liveOnline(!!other?.profile?.is_online, other?.profile?.last_seen)} />
        )}
        <View style={styles.personText}>
          <ZText variant="heading" numberOfLines={1}>
            {title}
          </ZText>
          {!!subtitle && (
            <ZText variant="caption" color={typingUser ? 'accent' : 'textSecondary'} numberOfLines={1}>
              {subtitle}
            </ZText>
          )}
        </View>
      </Pressable>
      <IconButton name="ellipsis-vertical" size={20} label={t('Más opciones')} onPress={chatMenu} />
    </View>
  );

  if (state !== 'ready') {
    return (
      <SafeAreaView style={styles.root} edges={['top', 'bottom']}>
        {header}
        {state === 'loading' ? (
          <ActivityIndicator color={colors.text} style={styles.loader} />
        ) : (
          <EmptyState
            icon="alert-circle-outline"
            title={t('No se pudo abrir el chat')}
            message={error ?? t('Revisa tu conexión e inténtalo de nuevo.')}
            actionLabel={t('Volver')}
            onAction={() => router.back()}
          />
        )}
      </SafeAreaView>
    );
  }

  const canWrite = !(info?.type === 'direct' && !other); // el otro salió del chat

  return (
    <SafeAreaView style={styles.root} edges={['top', 'bottom']}>
      {header}
      <KeyboardSafeView style={styles.flex}>
        {rows.length === 0 ? (
          // Sin mensajes: se muestra fuera de la lista (la lista está invertida y voltearía el texto)
          <View style={styles.emptyWrap}>
            <EmptyState icon="chatbubble-ellipses-outline" title={t('Sin mensajes')} message={t('Envía el primer mensaje de esta conversación.')} />
            {typingUser && <TypingIndicator />}
          </View>
        ) : (
        <FlatList
          data={rows}
          inverted
          keyExtractor={(r) => (r.kind === 'message' ? r.message.id : r.key)}
          onEndReached={loadOlder}
          onEndReachedThreshold={0.4}
          keyboardShouldPersistTaps="handled"
          ListHeaderComponent={typingUser ? <TypingIndicator /> : undefined}
          renderItem={({ item, index }) => {
            if (item.kind === 'day') return <DateSeparator label={item.label} />;
            const m = item.message;
            const mine = m.sender_id === me;
            const sender = members.get(m.sender_id)?.profile;
            // En grupos, la foto va en el último mensaje seguido de la misma persona
            const next = rows[index - 1];
            const lastOfRun = !next || next.kind === 'day' || next.message.sender_id !== m.sender_id;
            return (
              <MessageBubble
                message={m}
                mine={mine}
                status={statusOf(m)}
                senderPhoto={sender?.photo_url}
                showAvatar={lastOfRun}
                senderName={isGroup && !mine ? sender?.display_name || sender?.username : undefined}
                mediaUri={mediaUriOf(m)}
                onPressMedia={() => {
                  const u = mediaUriOf(m);
                  if (u && (m.message_type === 'image' || m.message_type === 'video')) setViewer({ kind: m.message_type, uri: u });
                }}
                onLongPress={() => messageMenu(m)}
              />
            );
          }}
        />
        )}
        {!!notice && (
          <View style={styles.notice}>
            <FormNotice message={notice} />
          </View>
        )}
        {canWrite ? (
          <ChatInput
            onSend={(text) => void sendText(text)}
            onTyping={onTyping}
            onAttach={attachMenu}
            onVoiceMessage={(v) => void sendMedia({ kind: 'audio', uri: v.uri })}
            onNotice={setNotice}
          />
        ) : (
          <View style={styles.notice}>
            <ZText color="textSecondary" center style={styles.closed}>
              {t('La otra persona salió de este chat.')}
            </ZText>
            <ZButton title={t('Volver')} variant="outline" onPress={() => router.back()} />
          </View>
        )}
      </KeyboardSafeView>
      {viewer && viewer.kind === 'image' && <ImageViewer visible uri={viewer.uri} onClose={() => setViewer(null)} />}
      {viewer && viewer.kind !== 'image' && <MediaViewer visible kind={viewer.kind} uri={viewer.uri} onClose={() => setViewer(null)} />}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  flex: { flex: 1 },
  loader: { marginTop: spacing.xxl },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.divider,
  },
  person: { flex: 1, flexDirection: 'row', alignItems: 'center', marginLeft: spacing.sm },
  personText: { marginLeft: spacing.md, flexShrink: 1 },
  groupIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyWrap: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  notice: { paddingHorizontal: spacing.lg, paddingVertical: spacing.md, gap: spacing.sm },
  closed: { marginBottom: spacing.sm },
});
