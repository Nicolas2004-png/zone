import { memo } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import type { Message, MessageStatus } from '@/types';
import { colors, fonts, radius, spacing, onMedia } from '@/theme';
import { useT } from '@/i18n/useT';
import { formatClock } from '@/utils/format';
import { Avatar } from './Avatar';
import { AudioMessage } from './AudioMessage';
import { ZText } from './ZText';

type Props = {
  message: Message;
  /** true = lo envié yo (derecha, negro con borde blanco). */
  mine: boolean;
  status?: MessageStatus;
  /** Foto del remitente (solo mensajes recibidos). */
  senderPhoto?: string | null;
  /** Muestra la foto solo en el último mensaje de un grupo seguido. */
  showAvatar?: boolean;
  /** Nombre del remitente (chats grupales). */
  senderName?: string;
  /** Texto del mensaje al que responde. */
  replyPreview?: string;
  /** Dirección que se puede mostrar o reproducir (enlace firmado o archivo local). null = aún cargando. */
  mediaUri?: string | null;
  onLongPress?: () => void;
  onPressMedia?: () => void;
};

/** Burbuja de mensaje (diseño: mensajes.png, pantalla central). */
function MessageBubbleBase({
  message: m,
  mine,
  status = 'sent',
  senderPhoto,
  showAvatar = true,
  senderName,
  replyPreview,
  mediaUri,
  onLongPress,
  onPressMedia,
}: Props) {
  const t = useT();
  const deleted = !!m.deleted_at;
  const hasMedia = !deleted && (m.message_type === 'image' || m.message_type === 'video');

  return (
    <View style={[styles.row, mine ? styles.rowMine : styles.rowTheirs]}>
      {!mine && <View style={styles.avatarSlot}>{showAvatar && <Avatar uri={senderPhoto} size={36} />}</View>}

      <Pressable
        onLongPress={onLongPress}
        delayLongPress={300}
        style={[styles.bubble, mine ? styles.mine : styles.theirs, hasMedia && styles.mediaBubble]}
      >
        {!!senderName && !mine && (
          <ZText variant="small" color="textSecondary" style={styles.sender}>
            {senderName}
          </ZText>
        )}

        {!!replyPreview && !deleted && (
          <View style={styles.reply}>
            <ZText variant="caption" color="textSecondary" numberOfLines={2}>
              {replyPreview}
            </ZText>
          </View>
        )}

        {hasMedia && (
          <Pressable onPress={mediaUri ? onPressMedia : undefined} style={styles.media}>
            {m.message_type === 'image' && !!mediaUri && (
              <Image source={{ uri: mediaUri }} style={StyleSheet.absoluteFill} contentFit="cover" transition={200} />
            )}
            {status === 'sending' ? (
              <ActivityIndicator color={colors.accent} />
            ) : !mediaUri ? (
              <ActivityIndicator color={colors.textSecondary} />
            ) : (
              m.message_type === 'video' && (
                <View style={styles.play}>
                  <Ionicons name="play" size={22} color={onMedia} />
                </View>
              )
            )}
          </Pressable>
        )}

        {m.message_type === 'audio' && !deleted && <AudioMessage uri={mediaUri ?? null} sending={status === 'sending'} />}

        {deleted ? (
          <ZText color="textSecondary" style={styles.deleted}>
            {t('Mensaje eliminado')}
          </ZText>
        ) : (
          !!m.content && <ZText style={hasMedia && styles.caption}>{m.content}</ZText>
        )}

        <View style={[styles.meta, hasMedia && styles.metaMedia]}>
          <ZText variant="small" color="textSecondary">
            {formatClock(m.created_at)}
          </ZText>
          {mine && !deleted && <StatusIcon status={status} />}
        </View>
      </Pressable>
    </View>
  );
}

/** ✓ enviado · ✓✓ gris entregado · ✓✓ blanco leído · reloj enviando */
function StatusIcon({ status }: { status: MessageStatus }) {
  if (status === 'sending') return <Ionicons name="time-outline" size={12} color={colors.textSecondary} style={styles.status} />;
  const color = status === 'read' ? colors.accent : colors.textSecondary;
  const name = status === 'sent' ? 'checkmark' : 'checkmark-done';
  return <Ionicons name={name} size={14} color={color} style={styles.status} />;
}

export const MessageBubble = memo(MessageBubbleBase);

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'flex-end', marginVertical: 3, paddingHorizontal: spacing.lg },
  rowMine: { justifyContent: 'flex-end' },
  rowTheirs: { justifyContent: 'flex-start' },
  avatarSlot: { width: 36, marginRight: spacing.sm },
  bubble: { maxWidth: '78%', borderRadius: 20, paddingHorizontal: spacing.lg, paddingVertical: spacing.md },
  mine: { backgroundColor: colors.accentSoft, borderWidth: 1, borderColor: colors.accent, borderBottomRightRadius: 6 },
  theirs: { backgroundColor: colors.surfaceElevated, borderBottomLeftRadius: 6 },
  mediaBubble: { padding: 4, width: '72%' },
  sender: { marginBottom: 2 },
  reply: {
    borderLeftWidth: 2,
    borderLeftColor: colors.borderStrong,
    paddingLeft: spacing.sm,
    marginBottom: spacing.sm,
  },
  media: {
    aspectRatio: 4 / 3,
    borderRadius: radius.lg,
    overflow: 'hidden',
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  play: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: 'rgba(0,0,0,0.55)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  caption: { paddingHorizontal: spacing.md, paddingTop: spacing.sm },
  deleted: { fontStyle: 'italic' },
  meta: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-end', marginTop: 4 },
  metaMedia: { paddingHorizontal: spacing.md, paddingBottom: spacing.xs },
  status: { marginLeft: 4 },
});

