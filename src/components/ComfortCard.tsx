// Tarjeta de la Zona de confort: más color y más aire que la del feed. Cada categoría tiene su propio color.
import { memo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import { comfortInfo, tint } from '@/constants/comfort';
import type { Post } from '@/types';
import { useT } from '@/i18n/useT';
import { colors, fonts, radius, spacing } from '@/theme';
import { scaleText } from '@/theme/textScale';
import { formatCount, timeAgo } from '@/utils/format';
import { Avatar } from './Avatar';
import { IconButton } from './IconButton';
import { InlineVideo } from './InlineVideo';
import { LikeButton } from './LikeButton';
import { ZText } from './ZText';

type Props = {
  post: Post;
  liked?: boolean;
  saved?: boolean;
  onLike?: () => void;
  onSave?: () => void;
  onComment?: () => void;
  onMore?: () => void;
  onPressAuthor?: () => void;
};

function ComfortCardBase({ post, liked, saved, onLike, onSave, onComment, onMore, onPressAuthor }: Props) {
  const t = useT();
  const info = comfortInfo(post.comfort_category);
  const color = info?.color ?? colors.accent;
  const hasMedia = post.media_type !== 'text' && !!post.media_url;
  const isWords = !hasMedia; // escritura e ideas: el texto es la obra

  return (
    <View style={[styles.card, { backgroundColor: tint(color, 0.07), borderColor: tint(color, 0.28) }]}>
      <View style={styles.top}>
        <View style={[styles.pill, { backgroundColor: tint(color, 0.18) }]}>
          <Ionicons name={info?.icon ?? 'sparkles-outline'} size={14} color={color} />
          <ZText variant="small" style={[styles.pillText, { color }]}>
            {t(info?.label ?? 'Otro')}
          </ZText>
        </View>
        <ZText variant="small" color="textMuted" style={styles.time}>
          {timeAgo(post.created_at)}
        </ZText>
        <IconButton name="ellipsis-horizontal" size={20} label={t('Más opciones')} onPress={onMore} />
      </View>

      {post.media_type === 'image' && !!post.media_url && (
        <Pressable onPress={onComment} style={styles.media}>
          <Image source={{ uri: post.media_url }} style={StyleSheet.absoluteFill} contentFit="cover" transition={250} />
        </Pressable>
      )}
      {post.media_type === 'video' && !!post.media_url && <InlineVideo uri={post.media_url} style={styles.media} />}

      {!!post.description && (
        <Pressable onPress={onComment}>
          {isWords && <View style={[styles.bar, { backgroundColor: color }]} />}
          <ZText style={scaleText(isWords ? [styles.words, { color: colors.text }] : styles.caption)}>{post.description}</ZText>
        </Pressable>
      )}

      <View style={styles.footer}>
        <Pressable onPress={onPressAuthor} style={styles.author} accessibilityRole="button">
          <Avatar uri={post.author?.photo_url} size={28} />
          <ZText variant="caption" numberOfLines={1} style={styles.name}>
            {post.author?.username ?? ''}
          </ZText>
        </Pressable>
        <View style={styles.action}>
          <LikeButton liked={!!liked} onPress={onLike} size={22} />
          <ZText variant="caption" style={styles.count}>
            {formatCount(post.likes_count)}
          </ZText>
        </View>
        <View style={styles.action}>
          <IconButton name="chatbubble-outline" size={21} label={t('Comentarios')} onPress={onComment} />
          <ZText variant="caption" style={styles.count}>
            {formatCount(post.comments_count)}
          </ZText>
        </View>
        <IconButton
          name={saved ? 'bookmark' : 'bookmark-outline'}
          size={21}
          color={saved ? color : colors.text}
          label={saved ? t('Quitar de guardados') : t('Guardar')}
          onPress={onSave}
        />
      </View>
    </View>
  );
}

export const ComfortCard = memo(ComfortCardBase);

const styles = StyleSheet.create({
  card: {
    marginHorizontal: spacing.lg,
    marginBottom: spacing.lg,
    padding: spacing.lg,
    borderRadius: 24,
    borderWidth: 1,
  },
  top: { flexDirection: 'row', alignItems: 'center', marginBottom: spacing.md },
  pill: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: spacing.md, paddingVertical: 5, borderRadius: radius.pill },
  pillText: { marginLeft: 6, fontFamily: fonts.semibold },
  time: { flex: 1, marginLeft: spacing.md },
  media: { aspectRatio: 4 / 5, borderRadius: 18, overflow: 'hidden', backgroundColor: colors.surface, marginBottom: spacing.md },
  bar: { width: 36, height: 4, borderRadius: 2, marginBottom: spacing.md },
  words: { fontFamily: fonts.medium, fontSize: 19, lineHeight: 29 },
  caption: { fontSize: 15, lineHeight: 22, color: colors.text },
  footer: { flexDirection: 'row', alignItems: 'center', marginTop: spacing.lg },
  author: { flex: 1, flexDirection: 'row', alignItems: 'center' },
  name: { marginLeft: spacing.sm, flexShrink: 1 },
  action: { flexDirection: 'row', alignItems: 'center', marginRight: spacing.md },
  count: { marginLeft: 4 },
});
