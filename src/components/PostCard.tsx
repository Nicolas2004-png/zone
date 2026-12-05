import { memo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import type { Post } from '@/types';
import { colors, fonts, radius, spacing } from '@/theme';
import { formatCount, timeAgo } from '@/utils/format';
import { Avatar } from './Avatar';
import { IconButton } from './IconButton';
import { ZText } from './ZText';

type Props = {
  post: Post;
  liked?: boolean;
  saved?: boolean;
  onLike?: () => void;
  onComment?: () => void;
  onShare?: () => void;
  onSave?: () => void;
  onPressAuthor?: () => void;
  onPressMedia?: () => void;
  onMore?: () => void;
};

/** Tarjeta de publicación del feed (diseño: login_principal.png, pantalla central). */
function PostCardBase({
  post,
  liked,
  saved,
  onLike,
  onComment,
  onShare,
  onSave,
  onPressAuthor,
  onPressMedia,
  onMore,
}: Props) {
  const author = post.author;
  const mediaUri = post.media_type === 'video' ? post.thumbnail_url : post.media_url;

  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <Pressable onPress={onPressAuthor} style={styles.author} accessibilityRole="button">
          <Avatar uri={author?.photo_url} size={40} />
          <View style={styles.authorText}>
            <View style={styles.nameRow}>
              <ZText variant="bodyStrong" numberOfLines={1}>
                {author?.username ?? ''}
              </ZText>
              {author?.is_verified && (
                <Ionicons name="checkmark-circle" size={14} color={colors.text} style={styles.verified} />
              )}
            </View>
            <ZText variant="caption" color="textSecondary">
              {timeAgo(post.created_at)}
            </ZText>
          </View>
        </Pressable>
        <IconButton name="ellipsis-vertical" size={18} label="Más opciones" onPress={onMore} />
      </View>

      {!!post.description && <ZText style={styles.description}>{post.description}</ZText>}

      {post.media_type !== 'text' && !!mediaUri && (
        <Pressable onPress={onPressMedia} style={styles.media}>
          <Image source={{ uri: mediaUri }} style={StyleSheet.absoluteFill} contentFit="cover" transition={250} />
          {post.media_type === 'video' && (
            <View style={styles.play}>
              <Ionicons name="play" size={26} color={colors.text} />
            </View>
          )}
        </Pressable>
      )}

      <View style={styles.actions}>
        <View style={styles.action}>
          <IconButton
            name={liked ? 'heart' : 'heart-outline'}
            label={liked ? 'Quitar me gusta' : 'Me gusta'}
            onPress={onLike}
          />
          <ZText variant="caption" style={styles.count}>
            {formatCount(post.likes_count)}
          </ZText>
        </View>
        <View style={styles.action}>
          <IconButton name="chatbubble-outline" label="Comentar" onPress={onComment} />
          <ZText variant="caption" style={styles.count}>
            {formatCount(post.comments_count)}
          </ZText>
        </View>
        <IconButton name="arrow-redo-outline" label="Compartir" onPress={onShare} />
        <View style={styles.spacer} />
        <IconButton name={saved ? 'bookmark' : 'bookmark-outline'} label={saved ? 'Quitar de guardados' : 'Guardar'} onPress={onSave} />
      </View>
    </View>
  );
}

export const PostCard = memo(PostCardBase);

const styles = StyleSheet.create({
  card: {
    paddingVertical: spacing.lg,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.divider,
  },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: spacing.lg },
  author: { flex: 1, flexDirection: 'row', alignItems: 'center' },
  authorText: { marginLeft: spacing.md, flexShrink: 1 },
  nameRow: { flexDirection: 'row', alignItems: 'center' },
  verified: { marginLeft: 4 },
  description: { paddingHorizontal: spacing.lg, marginTop: spacing.md },
  media: {
    marginTop: spacing.md,
    marginHorizontal: spacing.lg,
    aspectRatio: 4 / 3,
    borderRadius: radius.lg,
    overflow: 'hidden',
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  play: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: 'rgba(0,0,0,0.55)',
    borderWidth: 1,
    borderColor: colors.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actions: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: spacing.md, marginTop: spacing.md },
  action: { flexDirection: 'row', alignItems: 'center', marginRight: spacing.lg },
  count: { marginLeft: 2, fontFamily: fonts.medium },
  spacer: { flex: 1 },
});
