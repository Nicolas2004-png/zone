import { memo, useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import { comfortInfo, tint } from '@/constants/comfort';
import type { Post } from '@/types';
import { useT } from '@/i18n/useT';
import { colors, fonts, radius, spacing } from '@/theme';
import { formatCount, timeAgo } from '@/utils/format';
import { Avatar } from './Avatar';
import { HeartBurst } from './HeartBurst';
import { IconButton } from './IconButton';
import { InlineVideo } from './InlineVideo';
import { LikeButton } from './LikeButton';
import { HashtagText } from './HashtagText';
import { ImageViewer } from './ImageViewer';
import { PollView } from './PollView';
import { ZText } from './ZText';
import { VerifiedBadge } from './VerifiedBadge';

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
  const t = useT();
  const author = post.author;
  const comfort = comfortInfo(post.comfort_category);
  const [burst, setBurst] = useState(0);
  const lastTap = useRef(0);
  const tapTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [viewer, setViewer] = useState(false);
  const [ratio, setRatio] = useState(4 / 3);

  // Doble toque sobre la foto = me gusta (solo da, no quita)
  const onMediaPress = () => {
    const now = Date.now();
    if (now - lastTap.current < 300) {
      lastTap.current = 0;
      if (tapTimer.current) clearTimeout(tapTimer.current);
      setBurst((b) => b + 1);
      if (!liked) onLike?.();
    } else {
      lastTap.current = now;
      if (tapTimer.current) clearTimeout(tapTimer.current);
      tapTimer.current = setTimeout(() => {
        lastTap.current = 0;
        if (onPressMedia) onPressMedia();
        else setViewer(true);
      }, 300);
    }
  };
  const mediaUri = post.media_url;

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
                <VerifiedBadge size={14} style={styles.verified} />
              )}
            </View>
            <ZText variant="caption" color="textSecondary" numberOfLines={1}>
              {timeAgo(post.created_at)}
              {post.location ? `  ·  ${post.location}` : ''}
              {post.edited_at ? `  ·  ${t('editada')}` : ''}
            </ZText>
          </View>
        </Pressable>
        <IconButton name="ellipsis-vertical" size={18} label={t('Más opciones')} onPress={onMore} />
      </View>

      {!!comfort && (
        <View style={[styles.zoneTag, { backgroundColor: tint(comfort.color, 0.14) }]}>
          <Ionicons name={comfort.icon} size={13} color={comfort.color} />
          <ZText variant="small" style={[styles.zoneTagText, { color: comfort.color }]}>
            {t('Zona')} · {t(comfort.label)}
          </ZText>
        </View>
      )}

      {!!post.description && <HashtagText text={post.description} style={styles.description} />}

      {!!post.is_poll && <PollView postId={post.id} />}

      {post.media_type === 'image' && !!mediaUri && (
        <Pressable onPress={onMediaPress} style={[styles.media, { aspectRatio: ratio }]}>
          <Image
            source={{ uri: mediaUri }}
            style={StyleSheet.absoluteFill}
            contentFit="cover"
            transition={250}
            onLoad={(e) => {
              const { width, height } = e.source;
              if (width && height) setRatio(Math.min(1.91, Math.max(0.8, width / height)));
            }}
          />
          <HeartBurst trigger={burst} />
        </Pressable>
      )}
      {post.media_type === 'image' && !!mediaUri && <ImageViewer visible={viewer} uri={mediaUri} onClose={() => setViewer(false)} />}
      {post.media_type === 'video' && !!mediaUri && <InlineVideo uri={mediaUri} style={styles.videoBox} />}

      <View style={styles.actions}>
        <View style={styles.action}>
          <LikeButton liked={!!liked} onPress={onLike} />
          <ZText variant="caption" style={styles.count}>
            {formatCount(post.likes_count)}
          </ZText>
        </View>
        <View style={styles.action}>
          <IconButton name="chatbubble-outline" label={t('Comentar')} onPress={onComment} />
          <ZText variant="caption" style={styles.count}>
            {formatCount(post.comments_count)}
          </ZText>
        </View>
        <IconButton name="arrow-redo-outline" label={t('Compartir')} onPress={onShare} />
        <View style={styles.spacer} />
        <IconButton name={saved ? 'bookmark' : 'bookmark-outline'} color={saved ? colors.accent : colors.text} label={saved ? t('Quitar de guardados') : t('Guardar')} onPress={onSave} />
      </View>
    </View>
  );
}

export const PostCard = memo(PostCardBase);

const styles = StyleSheet.create({
  card: {
    paddingVertical: spacing.lg,
    marginHorizontal: 14,
    marginTop: 12,
    borderRadius: 26,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.divider,
  },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: spacing.lg },
  author: { flex: 1, flexDirection: 'row', alignItems: 'center' },
  authorText: { marginLeft: spacing.md, flexShrink: 1 },
  nameRow: { flexDirection: 'row', alignItems: 'center' },
  verified: { marginLeft: 4 },
  zoneTag: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    marginLeft: spacing.lg,
    marginTop: spacing.md,
    paddingHorizontal: spacing.sm,
    paddingVertical: 3,
    borderRadius: radius.pill,
    backgroundColor: colors.accentSoft,
  },
  zoneTagText: { marginLeft: 4, color: colors.accent },
  description: { paddingHorizontal: spacing.lg, marginTop: spacing.md },
  media: {
    marginTop: spacing.md,
    marginHorizontal: spacing.lg,
    borderRadius: radius.lg,
    overflow: 'hidden',
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  videoBox: { marginTop: spacing.md, marginHorizontal: spacing.lg },
  actions: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: spacing.md, marginTop: spacing.md },
  action: { flexDirection: 'row', alignItems: 'center', marginRight: spacing.lg },
  count: { marginLeft: 2, fontFamily: fonts.medium },
  spacer: { flex: 1 },
});
