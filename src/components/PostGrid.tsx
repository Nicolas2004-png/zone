// Cuadrícula de 3 columnas del perfil (fotos, videos y textos).
import { Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import type { Post } from '@/types';
import { colors, spacing } from '@/theme';
import { ZText } from './ZText';

const GAP = 2;

type Props = {
  posts: Post[];
  onPressPost?: (post: Post) => void;
};

export function PostGrid({ posts, onPressPost }: Props) {
  const { width } = useWindowDimensions();
  const size = (width - GAP * 2) / 3;

  return (
    <View style={styles.grid}>
      {posts.map((p) => {
        const uri = p.media_type === 'image' ? p.media_url : p.thumbnail_url;
        return (
          <Pressable key={p.id} onPress={() => onPressPost?.(p)} style={[styles.cell, { width: size, height: size }]}>
            {p.media_type === 'video' && !uri ? (
              <Ionicons name="videocam" size={28} color={colors.textSecondary} style={styles.center} />
            ) : p.media_type !== 'text' && uri ? (
              <Image source={{ uri }} style={StyleSheet.absoluteFill} contentFit="cover" transition={150} />
            ) : (
              <ZText variant="caption" numberOfLines={5} style={styles.text}>
                {p.description}
              </ZText>
            )}
            {p.media_type === 'video' && !!uri && (
              <Ionicons name="play" size={18} color={colors.text} style={styles.icon} />
            )}
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: GAP },
  cell: { backgroundColor: colors.surface, justifyContent: 'center', overflow: 'hidden' },
  text: { padding: spacing.sm },
  center: { alignSelf: 'center' },
  icon: { position: 'absolute', top: 8, right: 8 },
});
