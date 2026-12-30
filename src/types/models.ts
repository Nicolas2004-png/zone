// Modelos de datos de ZONE (coinciden con docs/MODELO_DE_DATOS.md).
// Las columnas de la base de datos usan snake_case, igual que en Supabase.

export type UUID = string;
export type ISODate = string;

export interface Profile {
  id: UUID;
  username: string;
  display_name: string;
  photo_url: string | null;
  biography: string;
  is_verified: boolean;
  is_private: boolean;
  is_online: boolean;
  last_seen: ISODate | null;
  followers_count: number;
  following_count: number;
  posts_count: number;
  created_at: ISODate;
  updated_at: ISODate;
}

export type MediaType = 'text' | 'image' | 'video';
export type PostVisibility = 'public' | 'followers';
export type ComfortCategory = 'drawing' | 'photography' | 'writing' | 'crafts' | 'ideas' | 'other';

export interface Post {
  id: UUID;
  user_id: UUID;
  description: string;
  media_type: MediaType;
  media_url: string | null;
  thumbnail_url: string | null;
  visibility: PostVisibility;
  location?: string | null; // ubicación escrita por el autor
  allow_comments?: boolean; // false = comentarios desactivados
  edited_at?: string | null; // última vez que se editó el texto
  is_poll?: boolean; // publicación con encuesta
  poll_ends_at?: string | null;
  comfort_category?: ComfortCategory | null; // categoría de la Zona de confort (si se compartió allí)
  likes_count: number;
  comments_count: number;
  created_at: ISODate;
  updated_at: ISODate;
  author?: Pick<Profile, 'id' | 'username' | 'display_name' | 'photo_url' | 'is_verified'>;
}

export interface Challenge {
  id: UUID;
  title: string;
  description: string;
  category: ComfortCategory | null;
  starts_at: ISODate;
  ends_at: ISODate;
  entries: number;
  joined: boolean;
}

export interface Comment {
  id: UUID;
  post_id: UUID;
  user_id: UUID;
  content: string;
  likes_count: number;
  created_at: ISODate;
}

export type FollowRequestStatus = 'pending' | 'accepted' | 'rejected';

export type ConversationType = 'direct' | 'group';
export type MessageType = 'text' | 'image' | 'video' | 'audio' | 'post' | 'file';

export interface Conversation {
  id: UUID;
  type: ConversationType;
  name: string | null;
  photo_url: string | null;
  created_by: UUID;
  last_message: string | null;
  last_message_at: ISODate | null;
  created_at: ISODate;
  updated_at: ISODate;
}

export interface Message {
  id: UUID;
  conversation_id: UUID;
  sender_id: UUID;
  content: string | null;
  message_type: MessageType;
  media_url: string | null;
  shared_post_id: UUID | null;
  reply_to_id: UUID | null;
  created_at: ISODate;
  delivered_at: ISODate | null;
  deleted_at: ISODate | null;
}

export type NotificationType =
  | 'follow' | 'follow_request' | 'like' | 'comment' | 'message' | 'mention'
  | 'verified' | 'verification_rejected'; // avisos del sistema (sin remitente)

export interface AppNotification {
  id: UUID;
  recipient_id: UUID;
  sender_id: UUID | null; // null en los avisos del sistema (verificación)
  type: NotificationType;
  reference_id: UUID | null;
  is_read: boolean;
  created_at: ISODate;
}

export type ReportTarget = 'user' | 'post' | 'comment' | 'message' | 'conversation';
export type ReportStatus = 'pending' | 'reviewed' | 'actioned';

/** Estado de entrega de un mensaje propio. */
export type MessageStatus = 'sending' | 'sent' | 'delivered' | 'read';

/** Fila de la bandeja de entrada (datos combinados de conversación + otro participante). */
export interface ConversationPreview {
  id: UUID;
  type: ConversationType;
  title: string; // nombre de la persona o del grupo
  username: string | null; // null en grupos
  photo_url: string | null;
  is_verified: boolean;
  is_online: boolean;
  last_message: string | null;
  last_message_at: ISODate | null;
  unread_count: number;
  muted: boolean;
}

export type Audience = 'everyone' | 'followers' | 'none';
export type AutoplayMode = 'always' | 'wifi' | 'never';
export type AppLanguage = 'es' | 'en' | 'pt';
export type TextSize = 'small' | 'normal' | 'large';

/** Preferencias del usuario (tabla user_settings). */
export interface UserSettings {
  // Privacidad
  is_private: boolean;
  show_online_status: boolean;
  read_receipts: boolean;
  allow_messages_from: Audience;
  allow_mentions_from: Audience;
  // Notificaciones
  notify_paused: boolean;
  notify_likes: boolean;
  notify_comments: boolean;
  notify_follows: boolean;
  notify_follow_requests: boolean;
  notify_messages: boolean;
  notify_message_preview: boolean;
  notify_mentions: boolean;
  quiet_hours_enabled: boolean;
  quiet_start: number; // minutos desde la medianoche
  quiet_end: number;
  quiet_utc_offset: number; // minutos respecto a UTC
  // Contenido
  sensitive_content_filter: boolean;
  autoplay_videos: AutoplayMode;
  interests: string[];
  // Idioma y apariencia
  language: AppLanguage;
  text_size: TextSize;
  reduce_motion: boolean;
}

export type VerificationCategory = 'creator' | 'actor' | 'artist' | 'athlete' | 'journalist' | 'other';
export type VerificationStatus = 'pending' | 'approved' | 'rejected';
export interface VerificationRequest {
  id: UUID;
  category: VerificationCategory;
  links: string[];
  reason: string;
  status: VerificationStatus;
  review_note: string | null;
  created_at: ISODate;
  reviewed_at: ISODate | null;
}

/** Una opción de encuesta. `votes` y `total` son null hasta que la persona vota o la encuesta termina. */
export type PollOption = { id: string; position: number; label: string; votes: number | null };
export type Poll = { options: PollOption[]; myOption: string | null; endsAt: string; total: number | null };

export type Collection = { id: string; name: string };
