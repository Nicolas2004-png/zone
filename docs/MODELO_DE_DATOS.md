# Modelo de datos de ZONE (Supabase / PostgreSQL)

Todas las tablas tienen **Row Level Security** activado. Los `uuid` de usuario
vienen de `auth.users` (Supabase Auth).

```
auth.users (Supabase)
   │ 1:1
   ▼
profiles ──┬── profile_private (email, birth_date)
           ├── user_settings (notificaciones, idioma, apariencia, contenido)
           ├── blocks (blocker_id, blocked_id)
           ├── follows (follower_id, following_id)          PK compuesta → sin duplicados
           ├── follow_requests (from_id, to_id, status)
           ├── posts ──┬── post_likes (post_id, user_id)    PK compuesta → sin duplicados
           │           ├── comments ── comment_likes
           │           └── saved_posts (user_id, post_id)
           ├── conversation_participants ── conversations ── messages ── message_reads
           ├── notifications
           └── reports
```

## profiles
| Columna | Tipo | Notas |
|---|---|---|
| id | uuid PK | = auth.users.id |
| username | text único | 3–30 caracteres, `[a-z0-9._]` |
| display_name, photo_url, biography | text | |
| is_verified | boolean | solo admin |
| is_private | boolean | |
| is_online, last_seen | boolean, timestamptz | |
| followers_count, following_count, posts_count | int | solo triggers |
| created_at, updated_at | timestamptz | |

## profile_private
id (PK → profiles), email, birth_date — solo el dueño puede leer.

## user_settings
user_id PK, notify_likes, notify_comments, notify_follows, notify_messages,
notify_mentions, language, appearance, show_online_status, allow_messages_from
(`'everyone' | 'followers' | 'none'`), sensitive_content_filter, updated_at

## posts
| Columna | Tipo |
|---|---|
| id | uuid PK |
| user_id | uuid → profiles |
| description | text (≤ 2200) |
| media_type | `'text' \| 'image' \| 'video'` |
| media_url, thumbnail_url | text |
| visibility | `'public' \| 'followers'` |
| likes_count, comments_count | int (solo triggers) |
| created_at, updated_at | timestamptz |

El `username` y la foto del autor se obtienen con un *join* a `profiles`, así
nunca quedan desactualizados. Feed paginado por cursor:
`created_at < último` + `limit 15`. Índice `(user_id, created_at desc)`.

## comments
id, post_id, user_id, content, created_at, likes_count

## follows / follow_requests
- `follows (follower_id, following_id)` PK compuesta, `check follower_id <> following_id`.
- `follow_requests (from_id, to_id, status, created_at)` para cuentas privadas; al aceptar, un trigger crea el `follow`.

## conversations / participantes / mensajes
- `conversations`: id, type (`'direct' | 'group'`), name, photo_url, created_by, created_at, updated_at, last_message, last_message_at
- `conversation_participants`: conversation_id, user_id, role (`'admin' | 'member'`), joined_at, last_read_at
- `messages`: id, conversation_id, sender_id, content, message_type
  (`'text' | 'image' | 'video' | 'audio' | 'post' | 'file'`), media_url,
  shared_post_id, reply_to_id, created_at, delivered_at, deleted_at
- Estado de lectura: `last_read_at` por participante (más barato que una fila por mensaje).
- Tiempo real: Supabase Realtime escucha `messages` por conversación; presencia y "escribiendo..." usan canales de Realtime (sin escribir en la base).

## notifications
id, recipient_id, sender_id, type
(`'follow' | 'follow_request' | 'like' | 'comment' | 'message' | 'mention'`),
reference_id, is_read, created_at — creadas por triggers, respetando `user_settings`.

## reports
id, reporter_id, target_type (`'user' | 'post' | 'comment' | 'message' | 'conversation'`),
target_id, reason, details, status (`'pending' | 'reviewed' | 'actioned'`), created_at —
el usuario solo puede **crear**; el estado lo cambia un administrador.

## Storage (buckets)
```
avatars/{uid}/avatar.jpg                       público
posts/{uid}/{postId}/{archivo}                 público (URLs no adivinables)
chats/{conversationId}/{messageId}/{archivo}   privado, solo participantes (URLs firmadas)
```
Límites: imágenes ≤ 10 MB (jpg, png, webp) · videos ≤ 50 MB (mp4, mov) · audio ≤ 10 MB.
