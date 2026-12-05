# Modelo de datos de ZONE (Cloud Firestore)

```
users/{uid}                         perfil público
  └─ private/info                   email, birthDate (solo el dueño)
  └─ settings/preferences           notificaciones, idioma, apariencia, contenido
  └─ blocked/{blockedUid}           usuarios bloqueados
  └─ saved/{postId}                 publicaciones guardadas
usernames/{username}                → { uid }  (garantiza usernames únicos)

posts/{postId}
  └─ likes/{uid}                    1 doc por usuario → sin likes duplicados
  └─ comments/{commentId}
       └─ likes/{uid}

follows/{followerId_followingId}    { followerId, followingId, createdAt }
followRequests/{fromId_toId}        { fromId, toId, status, createdAt }

conversations/{conversationId}
  └─ messages/{messageId}
  └─ typing/{uid}                   indicador "escribiendo..."

notifications/{notificationId}      { recipientId, senderId, type, referenceId, isRead }
reports/{reportId}                  { reporterId, targetType, targetId, reason, status }
```

Los IDs compuestos (`A_B`) hacen imposible seguir dos veces a la misma persona.

## users/{uid}
| Campo | Tipo |
|---|---|
| uid, username, displayName, photoURL, biography | string |
| isVerified, isPrivate, isOnline | boolean |
| lastSeen, createdAt, updatedAt | timestamp |
| followersCount, followingCount, postsCount | number (solo Cloud Functions) |

## posts/{postId}
| Campo | Tipo |
|---|---|
| postId, userId, username, userPhoto, description | string |
| mediaType | `'text' \| 'image' \| 'video'` |
| mediaURL, thumbnailURL | string \| null |
| visibility | `'public' \| 'followers'` |
| likesCount, commentsCount | number (solo Cloud Functions) |
| createdAt, updatedAt | timestamp |

Feed paginado: `orderBy('createdAt','desc').limit(15)` + `startAfter(último)`.

## comments
commentId, postId, userId, content, createdAt, likesCount

## conversations/{id}
conversationId, participants[], conversationType (`'direct' \| 'group'`),
groupName, groupPhoto, admins[], createdAt, updatedAt, lastMessage,
lastMessageAt, unreadCount{uid: n}

Chat directo: ID = uids ordenados `uidA_uidB` (un solo chat por pareja).

## messages/{id}
messageId, senderId, content, messageType
(`'text' \| 'image' \| 'video' \| 'audio' \| 'post' \| 'file'`), mediaURL,
createdAt, deliveredAt, readBy[], replyToMessageId, deleted

## notifications/{id}
notificationId, recipientId, senderId,
type (`'follow' \| 'follow_request' \| 'like' \| 'comment' \| 'message' \| 'mention'`),
referenceId, isRead, createdAt

## reports/{id}
reportId, reporterId, targetType (`'user' \| 'post' \| 'comment' \| 'message'`),
targetId, reason, createdAt, status (`'pending' \| 'reviewed' \| 'actioned'`) —
el usuario crea, solo administradores cambian el estado.

## Storage
```
users/{uid}/avatar/{file}
posts/{uid}/{postId}/{file}
chats/{conversationId}/{messageId}/{file}
```
Límites: imágenes ≤ 10 MB (jpg, png, webp, heic) · videos ≤ 100 MB (mp4, mov) · audio ≤ 10 MB.
