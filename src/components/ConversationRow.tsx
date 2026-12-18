import { memo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import type { ConversationPreview } from '@/types';
import { colors, fonts, spacing } from '@/theme';
import { useT } from '@/i18n/useT';
import { formatMessageTime } from '@/utils/format';
import { Avatar } from './Avatar';
import { ZText } from './ZText';
import { VerifiedBadge } from './VerifiedBadge';

type Props = {
  conversation: ConversationPreview;
  onPress?: () => void;
  onLongPress?: () => void;
};

/** Fila de la bandeja de mensajes (diseño: mensajes.png, pantalla izquierda). */
function ConversationRowBase({ conversation: c, onPress, onLongPress }: Props) {
  const t = useT();
  const unread = c.unread_count > 0;
  return (
    <Pressable
      onPress={onPress}
      onLongPress={onLongPress}
      style={({ pressed }) => [styles.row, pressed && { backgroundColor: colors.surface }]}
      accessibilityRole="button"
    >
      <Avatar uri={c.photo_url} size={56} online={c.is_online} />
      <View style={styles.body}>
        <View style={styles.titleRow}>
          <ZText variant="heading" numberOfLines={1} style={styles.title}>
            {c.title}
          </ZText>
          {c.is_verified && <VerifiedBadge size={15} style={styles.badge} />}
          {c.muted && <Ionicons name="notifications-off-outline" size={15} color={colors.textSecondary} style={styles.badge} />}
          {c.type === 'group' && (
            <Ionicons name="people-outline" size={15} color={colors.textSecondary} style={styles.badge} />
          )}
        </View>
        <ZText
          numberOfLines={1}
          color={unread ? 'text' : 'textSecondary'}
          style={unread && { fontFamily: fonts.semibold }}
        >
          {c.last_message ?? t('Nueva conversación')}
        </ZText>
      </View>
      <View style={styles.meta}>
        {!!c.last_message_at && (
          <ZText variant="caption" color="textSecondary">
            {formatMessageTime(c.last_message_at)}
          </ZText>
        )}
        {unread && (
          <View style={[styles.unread, c.muted && styles.unreadMuted]}>
            <ZText style={styles.unreadText}>{c.unread_count > 99 ? '99+' : c.unread_count}</ZText>
          </View>
        )}
      </View>
    </Pressable>
  );
}

export const ConversationRow = memo(ConversationRowBase);

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: spacing.lg, paddingVertical: spacing.md },
  body: { flex: 1, marginLeft: spacing.md },
  titleRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 2 },
  title: { flexShrink: 1 },
  badge: { marginLeft: 5 },
  meta: { alignItems: 'flex-end', marginLeft: spacing.sm, alignSelf: 'flex-start', paddingTop: 4 },
  unread: {
    marginTop: spacing.sm,
    minWidth: 20,
    height: 20,
    borderRadius: 10,
    paddingHorizontal: 5,
    backgroundColor: colors.text,
    alignItems: 'center',
    justifyContent: 'center',
  },
  unreadMuted: { backgroundColor: colors.textMuted },
  unreadText: { color: colors.background, fontFamily: fonts.semibold, fontSize: 11, lineHeight: 14 },
});
