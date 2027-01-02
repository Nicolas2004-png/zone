// Servicio de mensajería (chats directos y grupos).
// La app LEE las tablas; escribir pasa siempre por funciones del servidor (migración 004).
import { isSupabaseConfigured, supabase } from '@/lib/supabase';
import { manipulateAsync, SaveFormat } from 'expo-image-manipulator';
import { tr } from '@/i18n';
import { uploadFile } from '@/lib/uploadFile';
import { base64ToBytes } from '@/utils/base64';
import type { ConversationPreview, Message, MessageType } from '@/types';

export type ChatMember = {
  user_id: string;
  role: 'member' | 'admin';
  last_read_at: string;
  /** Hasta cuándo leyó, visible para los demás (respeta su ajuste de confirmaciones). */
  receipt_at: string;
  muted: boolean;
  profile: { id: string; username: string; display_name: string; photo_url: string | null; is_verified: boolean; is_online: boolean; last_seen: string | null } | null;
};
export type ChatInfo = { id: string; type: 'direct' | 'group'; name: string | null; members: ChatMember[] };
export type ChatHandlers = {
  onMessage: (m: Message) => void;
  onRead: (userId: string, at: string) => void;
  onTyping: (userId: string) => void;
};

export type Result<T> = { ok: true; data: T } | { ok: false; error: string };

const ERRORS: Record<string, string> = {
  zone_not_authenticated: 'Inicia sesión para continuar.',
  zone_invalid_target: 'No puedes iniciar un chat contigo mismo.',
  zone_user_not_found: 'Este usuario ya no está disponible.',
  zone_blocked: 'No puedes enviar mensajes a esta persona.',
  zone_messages_disabled: 'Esta persona no recibe mensajes.',
  zone_messages_followers_only: 'Esta persona solo recibe mensajes de quienes la siguen.',
  zone_invalid_name: 'El nombre del grupo debe tener entre 1 y 50 caracteres.',
  zone_group_not_connected: 'Solo puedes añadir a personas que sigues o que te siguen.',
  zone_group_too_large: 'Un grupo admite como máximo 50 personas.',
  zone_forbidden: 'No tienes permiso para hacer esto.',
  zone_rate_limit: 'Vas muy rápido. Espera un momento e inténtalo de nuevo.',
  zone_target_is_admin: 'Primero quítale el rol de administrador.',
  zone_use_leave: 'Para irte del grupo usa «Salir del grupo».',
  zone_invalid_media: 'El archivo no es válido.',
  zone_invalid_post: 'No puedes compartir esa publicación.',
  zone_invalid_reply: 'El mensaje al que respondes ya no existe.',
};

function message(error: { message?: string } | null): string {
  const raw = error?.message ?? '';
  if (ERRORS[raw]) return tr(ERRORS[raw]);
  if (/fetch|network/i.test(raw)) return tr('Sin conexión. Revisa tu internet e inténtalo de nuevo.');
  return tr('Ocurrió un error inesperado. Inténtalo de nuevo.');
}

const NOT_CONFIGURED = {
  ok: false,
  get error() { return tr('ZONE no está conectada a Supabase.'); },
} as const;
const MESSAGE_FIELDS = 'id, conversation_id, sender_id, content, message_type, media_path, shared_post_id, reply_to_id, created_at, deleted_at';
const PAGE_SIZE = 40;

type InboxRow = {
  id: string; type: 'direct' | 'group'; name: string | null; photo_path: string | null;
  last_message: string | null; last_message_at: string | null; unread_count: number | string; muted: boolean;
  other_id: string | null; other_username: string | null; other_display_name: string | null;
  other_photo_url: string | null; other_is_verified: boolean | null; other_is_online: boolean | null;
};

function toPreview(r: InboxRow): ConversationPreview {
  const isGroup = r.type === 'group';
  return {
    id: r.id,
    type: r.type,
    title: isGroup ? r.name ?? tr('Grupo') : r.other_display_name || r.other_username || tr('Usuario'),
    username: isGroup ? null : r.other_username,
    photo_url: isGroup ? null : r.other_photo_url,
    is_verified: !isGroup && !!r.other_is_verified,
    is_online: !isGroup && !!r.other_is_online,
    last_message: r.last_message,
    last_message_at: r.last_message_at,
    unread_count: Number(r.unread_count),
    muted: !!r.muted,
  };
}

function toMessage(m: Omit<Message, 'media_url' | 'delivered_at'> & { media_path: string | null }): Message {
  const { media_path, ...rest } = m;
  return { ...rest, media_url: media_path, delivered_at: null };
}

export const messageService = {
  async listConversations(): Promise<Result<ConversationPreview[]>> {
    if (!isSupabaseConfigured) return NOT_CONFIGURED;
    const { data, error } = await supabase.rpc('my_conversations');
    if (error) return { ok: false, error: message(error) };
    return { ok: true, data: ((data ?? []) as InboxRow[]).map(toPreview) };
  },

  async startDirect(otherId: string): Promise<Result<string>> {
    if (!isSupabaseConfigured) return NOT_CONFIGURED;
    const { data, error } = await supabase.rpc('start_direct_conversation', { p_other: otherId });
    return error ? { ok: false, error: message(error) } : { ok: true, data: data as string };
  },

  async createGroup(name: string, memberIds: string[]): Promise<Result<string>> {
    if (!isSupabaseConfigured) return NOT_CONFIGURED;
    const { data, error } = await supabase.rpc('create_group', { p_name: name, p_members: memberIds });
    return error ? { ok: false, error: message(error) } : { ok: true, data: data as string };
  },

  /** Mensajes más recientes primero; pasa `before` (created_at del más antiguo cargado) para paginar. */
  async getMessages(conversationId: string, before?: string): Promise<Result<Message[]>> {
    if (!isSupabaseConfigured) return NOT_CONFIGURED;
    let q = supabase.from('messages').select(MESSAGE_FIELDS).eq('conversation_id', conversationId)
      .order('created_at', { ascending: false }).limit(PAGE_SIZE);
    if (before) q = q.lt('created_at', before);
    const { data, error } = await q;
    if (error) return { ok: false, error: message(error) };
    return { ok: true, data: (data ?? []).map((m) => toMessage(m as never)) };
  },

  async send(
    conversationId: string,
    input: { content?: string; type?: MessageType; mediaPath?: string; sharedPostId?: string; replyTo?: string },
  ): Promise<Result<Message>> {
    if (!isSupabaseConfigured) return NOT_CONFIGURED;
    const { data, error } = await supabase.rpc('send_message', {
      p_conv: conversationId,
      p_content: input.content ?? null,
      p_type: input.type ?? 'text',
      p_media_path: input.mediaPath ?? null,
      p_shared_post_id: input.sharedPostId ?? null,
      p_reply_to: input.replyTo ?? null,
    });
    return error ? { ok: false, error: message(error) } : { ok: true, data: toMessage(data as never) };
  },

  /**
   * Envía una foto, un video o una nota de voz: sube el archivo al bucket privado `chat`
   * (ruta `<chat>/<yo>/<archivo>`) y después crea el mensaje.
   */
  async sendMedia(
    conversationId: string,
    userId: string,
    media: { kind: 'image' | 'video' | 'audio'; uri: string; mimeType?: string; caption?: string },
  ): Promise<Result<Message>> {
    if (!isSupabaseConfigured) return NOT_CONFIGURED;
    const stamp = `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
    const base = `${conversationId}/${userId}/${stamp}`;
    let path: string;
    try {
      if (media.kind === 'image') {
        path = `${base}.jpg`;
        const small = await manipulateAsync(media.uri, [{ resize: { width: 1080 } }], {
          compress: 0.8, format: SaveFormat.JPEG, base64: true,
        });
        const body = small.base64 ? base64ToBytes(small.base64) : new Uint8Array(0);
        if (body.length === 0) return { ok: false, error: tr('No se pudo leer la foto. Elige otra imagen.') };
        const up = await supabase.storage.from('chat').upload(path, body, { contentType: 'image/jpeg', upsert: false });
        if (up.error) return { ok: false, error: tr('No se pudo subir la foto ({msg}).', { msg: up.error.message }) };
      } else {
        const type = media.kind === 'audio' ? 'audio/mp4' : media.mimeType === 'video/quicktime' ? 'video/quicktime' : 'video/mp4';
        const ext = media.kind === 'audio' ? 'm4a' : type === 'video/quicktime' ? 'mov' : 'mp4';
        path = `${base}.${ext}`;
        const problem = await uploadFile('chat', path, media.uri, type);
        if (problem) return { ok: false, error: tr('No se pudo subir el archivo ({msg}).', { msg: problem }) };
      }
    } catch {
      return { ok: false, error: tr('No se pudo subir el archivo. Inténtalo de nuevo.') };
    }
    const r = await messageService.send(conversationId, { content: media.caption, type: media.kind, mediaPath: path });
    if (!r.ok) await supabase.storage.from('chat').remove([path]); // no dejar archivos huérfanos
    return r;
  },

  /** Silencia o reactiva los avisos de un chat (solo para mí). */
  async setMuted(conversationId: string, userId: string, muted: boolean): Promise<Result<null>> {
    if (!isSupabaseConfigured) return NOT_CONFIGURED;
    const { error } = await supabase.from('conversation_participants').update({ muted })
      .eq('conversation_id', conversationId).eq('user_id', userId);
    return error ? { ok: false, error: message(error) } : { ok: true, data: null };
  },

  async renameGroup(conversationId: string, name: string): Promise<Result<null>> {
    if (!isSupabaseConfigured) return NOT_CONFIGURED;
    const { error } = await supabase.rpc('rename_group', { p_conv: conversationId, p_name: name });
    return error ? { ok: false, error: message(error) } : { ok: true, data: null };
  },

  async addMembers(conversationId: string, userIds: string[]): Promise<Result<null>> {
    if (!isSupabaseConfigured) return NOT_CONFIGURED;
    const { error } = await supabase.rpc('add_group_members', { p_conv: conversationId, p_members: userIds });
    return error ? { ok: false, error: message(error) } : { ok: true, data: null };
  },

  async removeMember(conversationId: string, userId: string): Promise<Result<null>> {
    if (!isSupabaseConfigured) return NOT_CONFIGURED;
    const { error } = await supabase.rpc('remove_group_member', { p_conv: conversationId, p_user: userId });
    return error ? { ok: false, error: message(error) } : { ok: true, data: null };
  },

  async setAdmin(conversationId: string, userId: string, admin: boolean): Promise<Result<null>> {
    if (!isSupabaseConfigured) return NOT_CONFIGURED;
    const { error } = await supabase.rpc('set_group_admin', { p_conv: conversationId, p_user: userId, p_admin: admin });
    return error ? { ok: false, error: message(error) } : { ok: true, data: null };
  },

  async markRead(conversationId: string): Promise<void> {
    if (isSupabaseConfigured) await supabase.rpc('mark_conversation_read', { p_conv: conversationId });
  },

  async deleteMessage(messageId: string): Promise<Result<null>> {
    if (!isSupabaseConfigured) return NOT_CONFIGURED;
    const { error } = await supabase.rpc('delete_message', { p_msg: messageId });
    return error ? { ok: false, error: message(error) } : { ok: true, data: null };
  },

  async leave(conversationId: string): Promise<Result<null>> {
    if (!isSupabaseConfigured) return NOT_CONFIGURED;
    const { error } = await supabase.rpc('leave_conversation', { p_conv: conversationId });
    return error ? { ok: false, error: message(error) } : { ok: true, data: null };
  },

  /** Enlace temporal (1 h) para ver un archivo del chat, que vive en un bucket privado. */
  async getMediaUrl(path: string): Promise<string | null> {
    if (!isSupabaseConfigured) return null;
    const { data } = await supabase.storage.from('chat').createSignedUrl(path, 3600);
    return data?.signedUrl ?? null;
  },

  /** Datos del chat: tipo, nombre y miembros (con su perfil y hasta cuándo leyó cada uno). */
  async getChatInfo(conversationId: string): Promise<Result<ChatInfo>> {
    if (!isSupabaseConfigured) return NOT_CONFIGURED;
    const [conv, parts] = await Promise.all([
      supabase.from('conversations').select('id, type, name').eq('id', conversationId).maybeSingle(),
      supabase
        .from('conversation_participants')
        .select(
          'user_id, role, last_read_at, receipt_at, muted, profile:profiles!conversation_participants_user_id_fkey(id, username, display_name, photo_url, is_verified, is_online, last_seen)',
        )
        .eq('conversation_id', conversationId),
    ]);
    if (conv.error || parts.error) return { ok: false, error: tr('No se pudo cargar la conversación.') };
    if (!conv.data) return { ok: false, error: tr('Esta conversación ya no está disponible.') };
    return {
      ok: true,
      data: { ...(conv.data as Omit<ChatInfo, 'members'>), members: (parts.data ?? []) as unknown as ChatMember[] },
    };
  },

  /**
   * Abre el canal en tiempo real de un chat: mensajes nuevos, "leído" y "escribiendo…".
   * Devuelve `sendTyping` (avisar que escribo) y `close` (cerrar el canal).
   */
  openChat(conversationId: string, h: ChatHandlers) {
    if (!isSupabaseConfigured) return { sendTyping: () => {}, close: () => {} };
    const channel = supabase
      .channel(`chat:${conversationId}`, { config: { broadcast: { self: false } } })
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'messages', filter: `conversation_id=eq.${conversationId}` },
        (payload) => h.onMessage(toMessage(payload.new as never)),
      )
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'conversation_participants', filter: `conversation_id=eq.${conversationId}` },
        (payload) => {
          const row = payload.new as { user_id: string; receipt_at: string };
          h.onRead(row.user_id, row.receipt_at);
        },
      )
      .on('broadcast', { event: 'typing' }, ({ payload }) => h.onTyping((payload as { userId: string }).userId))
      .subscribe();
    return {
      sendTyping: (userId: string) => {
        void channel.send({ type: 'broadcast', event: 'typing', payload: { userId } });
      },
      close: () => {
        void supabase.removeChannel(channel);
      },
    };
  },

  /** Avisa cuando algo cambia en tus conversaciones (mensaje nuevo, te añaden a un chat…). Devuelve cómo cancelar. */
  subscribeInbox(userId: string, onChange: () => void): () => void {
    if (!isSupabaseConfigured) return () => {};
    const channel = supabase
      .channel(`inbox:${userId}:${Math.random().toString(36).slice(2, 8)}`)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages' }, () => onChange())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'conversation_participants' }, () => onChange())
      .subscribe();
    return () => { void supabase.removeChannel(channel); };
  },

  /** Mensajes nuevos en tiempo real. Devuelve la función para cancelar la suscripción. */
  subscribe(conversationId: string, onInsert: (m: Message) => void): () => void {
    if (!isSupabaseConfigured) return () => {};
    const channel = supabase
      .channel(`chat:${conversationId}`)
      .on('postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'messages', filter: `conversation_id=eq.${conversationId}` },
        (payload) => onInsert(toMessage(payload.new as never)))
      .subscribe();
    return () => { void supabase.removeChannel(channel); };
  },
};
