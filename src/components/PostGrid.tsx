// Cuadrícula del perfil: tarjetas redondeadas de 2 columnas con me gusta y comentarios.
import { Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import type { Post } from '@/types';
import { colors, radius, spacing, onMedia, iconMuted } from '@/theme';
import { formatCount } from '@/utils/format';
import { ZText } from './ZText';

const GAP = 10;
const PAD = 14;

type Props = {
  posts: Post[];
  onPressPost?: (post: Post) => void;
  onLongPressPost?: (post: Post) => void;
};

export function PostGrid({ posts, onPressPost, onLongPressPost }: Props) {
  const { width } = useWindowDimensions();
  const size = (width - PAD * 2 - GAP) / 2;

  return (
    <View style={styles.grid}>
      {posts.map((p) => {
        const uri = p.media_type === 'image' ? p.media_url : p.thumbnail_url;
        return (
          <Pressable key={p.id} onPress={() => onPressPost?.(p)} onLongPress={() => onLongPressPost?.(p)} style={[styles.cell, { width: size, height: size * 1.15 }]}>
            {p.media_type === 'video' && !uri ? (
              <Ionicons name="videocam" size={30} color={iconMuted} style={styles.center} />
            ) : p.media_type !== 'text' && uri ? (
              <Image source={{ uri }} style={StyleSheet.absoluteFill} contentFit="cover" transition={150} />
            ) : (
              <ZText variant="caption" numberOfLines={7} style={styles.text}>
                {p.description}
              </ZText>
            )}
            {p.media_type !== 'text' && (
              <View style={styles.type}>
                <Ionicons name={p.media_type === 'video' ? 'play' : 'image'} size={14} color={onMedia} />
              </View>
            )}
            <View style={styles.stats}>
              <Ionicons name="heart-outline" size={15} color={onMedia} />
              <ZText variant="small" style={[styles.num, { color: onMedia }]}>
                {formatCount(p.likes_count)}
              </ZText>
              <View style={styles.flex} />
              <Ionicons name="chatbubble-outline" size={14} color={onMedia} />
              <ZText variant="small" style={[styles.num, { color: onMedia }]}>
                {formatCount(p.comments_count)}
              </ZText>
            </View>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: GAP, paddingHorizontal: PAD, paddingTop: spacing.md },
  cell: {
    backgroundColor: colors.surface,
    justifyContent: 'center',
    overflow: 'hidden',
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.divider,
  },
  text: { padding: spacing.md },
  center: { alignSelf: 'center' },
  type: {
    position: 'absolute',
    top: 10,
    right: 10,
    width: 26,
    height: 26,
    borderRadius: 8,
    backgroundColor: 'rgba(0,0,0,0.6)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  stats: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingTop: 22,
    paddingBottom: 10,
    backgroundColor: 'rgba(0,0,0,0.45)',
  },
  num: { marginLeft: 5 },
  flex: { flex: 1 },
});
