// TEMPORAL — Galería de diseño (solo en modo desarrollo).
// Muestra cómo se verán los componentes con contenido de EJEMPLO, porque las
// pantallas reales están vacías hasta que se conecten a Supabase.
// Este archivo se elimina cuando todas las pantallas tengan datos reales.
import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { Asset } from 'expo-asset';
import {
  ChatInput,
  ConversationRow,
  DateSeparator,
  FormNotice,
  Header,
  MessageBubble,
  PostCard,
  PostGrid,
  ProfileHeader,
  Screen,
  SegmentedTabs,
  TypingIndicator,
  UserRow,
  ZText,
} from '@/components';
import type { ConversationPreview, Message, Post, Profile } from '@/types';
import { spacing } from '@/theme';

const sampleImage = Asset.fromModule(require('../../assets/logo.png')).uri;
const now = Date.now();
const iso = (msAgo: number) => new Date(now - msAgo).toISOString();

const posts: Post[] = [
  {
    id: 'p1',
    user_id: 'u',
    description: 'Ejemplo de publicación de solo texto en ZONE.',
    media_type: 'text',
    media_url: null,
    thumbnail_url: null,
    visibility: 'public',
    likes_count: 12500,
    comments_count: 842,
    created_at: iso(2 * 3600_000),
    updated_at: iso(0),
    author: { id: 'u', username: 'ejemplo', display_name: 'Ejemplo', photo_url: null, is_verified: false },
  },
  {
    id: 'p2',
    user_id: 'z',
    description: 'Ejemplo con fotografía.',
    media_type: 'image',
    media_url: sampleImage,
    thumbnail_url: null,
    visibility: 'public',
    likes_count: 37,
    comments_count: 4,
    created_at: iso(4 * 3600_000),
    updated_at: iso(0),
    author: { id: 'z', username: 'zone', display_name: 'ZONE', photo_url: sampleImage, is_verified: true },
  },
  {
    id: 'p3',
    user_id: 'u',
    description: 'Ejemplo de video (miniatura con botón de reproducir).',
    media_type: 'video',
    media_url: null,
    thumbnail_url: sampleImage,
    visibility: 'public',
    likes_count: 1_200_000,
    comments_count: 15300,
    created_at: iso(3 * 86400_000),
    updated_at: iso(0),
    author: { id: 'u', username: 'ejemplo', display_name: 'Ejemplo', photo_url: null, is_verified: false },
  },
];

const conversations: ConversationPreview[] = [
  { id: 'c1', type: 'direct', title: 'Ejemplo Uno', username: 'ejemplo_uno', photo_url: null, is_verified: false, is_online: true, last_message: 'Mensaje de ejemplo sin leer', last_message_at: iso(5 * 60_000), unread_count: 2 },
  { id: 'c2', type: 'direct', title: 'ZONE Oficial', username: 'zone', photo_url: sampleImage, is_verified: true, is_online: false, last_message: 'Bienvenido a ZONE', last_message_at: iso(26 * 3600_000), unread_count: 0 },
  { id: 'c3', type: 'group', title: 'Grupo de ejemplo', username: null, photo_url: null, is_verified: false, is_online: false, last_message: 'Ejemplo: mensaje en un grupo', last_message_at: iso(4 * 86400_000), unread_count: 0 },
];

const msg = (id: string, content: string | null, minutesAgo: number, extra: Partial<Message> = {}): Message => ({
  id,
  conversation_id: 'c1',
  sender_id: 'x',
  content,
  message_type: 'text',
  media_url: null,
  shared_post_id: null,
  reply_to_id: null,
  created_at: iso(minutesAgo * 60_000),
  delivered_at: null,
  deleted_at: null,
  ...extra,
});

const profile: Profile = {
  id: 'pr',
  username: 'usuario_ejemplo',
  display_name: 'Usuario Ejemplo',
  photo_url: null,
  biography: 'Biografía de ejemplo. ✨',
  is_verified: true,
  is_private: false,
  is_online: true,
  last_seen: null,
  followers_count: 12500,
  following_count: 456,
  posts_count: 128,
  created_at: iso(0),
  updated_at: iso(0),
};

type Tab = 'posts' | 'chat' | 'profile';

export default function DesignGallery() {
  const [tab, setTab] = useState<Tab>('profile');

  return (
    <Screen padded={false}>
      <View style={styles.pad}>
        <Header title="Galería de diseño" />
      </View>
      <SegmentedTabs
        tabs={[
          { key: 'posts', label: 'Publicaciones' },
          { key: 'chat', label: 'Mensajes' },
          { key: 'profile', label: 'Perfil' },
        ]}
        active={tab}
        onChange={setTab}
      />
      <ScrollView>
        <View style={styles.pad}>
          <FormNotice message="Contenido de ejemplo solo para revisar el diseño. No forma parte de la app." />
        </View>

        {tab === 'posts' &&
          posts.map((p, i) => <PostCard key={p.id} post={p} liked={i === 0} saved={i === 1} />)}

        {tab === 'chat' && (
          <>
            <Section title="Bandeja" />
            {conversations.map((c) => (
              <ConversationRow key={c.id} conversation={c} />
            ))}

            <Section title="Conversación" />
            <MessageBubble message={msg('m1', 'Mensaje recibido de ejemplo', 40)} mine={false} />
            <MessageBubble message={msg('m2', 'Mensaje enviado (leído)', 38)} mine status="read" />
            <MessageBubble message={msg('m3', 'Respuesta a un mensaje', 30)} mine={false} replyPreview="Mensaje enviado (leído)" />
            <MessageBubble message={msg('m4', 'Enviado y entregado', 28)} mine status="delivered" />
            <DateSeparator label="Hoy" />
            <MessageBubble message={msg('m5', null, 6, { message_type: 'image', media_url: sampleImage })} mine status="sent" />
            <MessageBubble message={msg('m6', null, 4, { message_type: 'audio', media_url: 'x' })} mine={false} />
            <MessageBubble message={msg('m7', 'x', 2, { deleted_at: iso(60_000) })} mine={false} />
            <MessageBubble message={msg('m8', 'Enviando...', 0)} mine status="sending" />
            <TypingIndicator />
            <ChatInput onSend={() => {}} replyingTo="Mensaje recibido de ejemplo" onCancelReply={() => {}} />

            <Section title="Usuarios (nuevo mensaje / seguidores)" />
            <UserRow user={{ id: 'u1', username: 'ejemplo_uno', display_name: 'Ejemplo Uno', photo_url: null, is_verified: false, is_online: true }} actionLabel="Enviar" />
            <UserRow user={{ id: 'u2', username: 'zone', display_name: 'ZONE Oficial', photo_url: sampleImage, is_verified: true }} actionLabel="Seguir" actionVariant="primary" />
          </>
        )}
        {tab === 'profile' && (
          <>
            <ProfileHeader profile={profile} isMe />
            <PostGrid posts={[...posts, ...posts, ...posts].map((p, i) => ({ ...p, id: `${p.id}-${i}` }))} />
            <Section title="Perfil de otra persona" />
            <ProfileHeader profile={{ ...profile, is_private: true, is_verified: false }} isMe={false} followState="requested" />
          </>
        )}
        <View style={styles.bottom} />
      </ScrollView>
    </Screen>
  );
}

function Section({ title }: { title: string }) {
  return (
    <ZText variant="caption" color="textSecondary" style={styles.section}>
      {title.toUpperCase()}
    </ZText>
  );
}

const styles = StyleSheet.create({
  pad: { paddingHorizontal: spacing.lg },
  section: { paddingHorizontal: spacing.lg, marginTop: spacing.xl, marginBottom: spacing.sm, letterSpacing: 1 },
  bottom: { height: spacing.xxxl },
});
