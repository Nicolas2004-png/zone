import { memo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import type { Comment, Profile } from '@/types';
import { colors, fonts, spacing } from '@/theme';
import { formatCount, timeAgo } from '@/utils/format';
import { Avatar } from './Avatar';
import { IconButton } from './IconButton';
import { ZText } from './ZText';

type Props = {
  comment: Comment & { author?: Pick<Profile, 'username' | 'photo_url' | 'is_verified'> };
  liked?: boolean;
  onLike?: () => void;
  onMore?: () => void;
  onPressAuthor?: () => void;
};

/** Un comentario: autor, texto, hora, me gusta y menú. */
function CommentRowBase({ comment, liked, onLike, onMore, onPressAuthor }: Props) {
  return (
    <View style={styles.row}>
      <Pressable onPress={onPressAuthor} accessibilityRole="button">
        <Avatar uri={comment.author?.photo_url} size={34} />
      </Pressable>
      <View style={styles.body}>
        <View style={styles.nameRow}>
          <ZText variant="bodyStrong" numberOfLines={1} onPress={onPressAuthor}>
            {comment.author?.username ?? ''}
          </ZText>
          {comment.author?.is_verified && (
            <Ionicons name="checkmark-circle" size={13} color={colors.text} style={styles.verified} />
          )}
          <ZText variant="caption" color="textSecondary" style={styles.time}>
            {timeAgo(comment.created_at)}
          </ZText>
        </View>
        <ZText>{comment.content}</ZText>
      </View>
      <View style={styles.side}>
        <IconButton name={liked ? 'heart' : 'heart-outline'} color={liked ? colors.accent : colors.text} size={18} label={liked ? 'Quitar me gusta' : 'Me gusta'} onPress={onLike} />
        <ZText variant="small" style={styles.count}>
          {comment.likes_count > 0 ? formatCount(comment.likes_count) : ' '}
        </ZText>
      </View>
      <IconButton name="ellipsis-vertical" size={16} label="Más opciones" onPress={onMore} />
    </View>
  );
}

export const CommentRow = memo(CommentRowBase);

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'flex-start', paddingHorizontal: spacing.lg, paddingVertical: spacing.md },
  body: { flex: 1, marginLeft: spacing.md },
  nameRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 2 },
  verified: { marginLeft: 4 },
  time: { marginLeft: spacing.sm },
  side: { alignItems: 'center', marginLeft: spacing.sm },
  count: { fontFamily: fonts.medium },
});
