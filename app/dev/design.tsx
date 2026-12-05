// TEMPORAL — Galería de diseño (solo en modo desarrollo).
// Muestra cómo se verán las tarjetas de publicación con contenido de EJEMPLO,
// porque el feed real estará vacío hasta la Fase 7. Este archivo se elimina en la Fase 7.
import { ScrollView, View, StyleSheet } from 'react-native';
import { Asset } from 'expo-asset';
import { FormNotice, Header, PostCard, Screen } from '@/components';
import type { Post } from '@/types';
import { spacing } from '@/theme';

const sampleImage = Asset.fromModule(require('../../assets/logo.png')).uri;
const now = Date.now();

const examples: Post[] = [
  {
    id: 'ejemplo-1',
    user_id: 'ejemplo',
    description: 'Ejemplo de publicación de solo texto en ZONE.',
    media_type: 'text',
    media_url: null,
    thumbnail_url: null,
    visibility: 'public',
    likes_count: 12500,
    comments_count: 842,
    created_at: new Date(now - 2 * 3600_000).toISOString(),
    updated_at: new Date(now).toISOString(),
    author: { id: 'ejemplo', username: 'ejemplo', display_name: 'Ejemplo', photo_url: null, is_verified: false },
  },
  {
    id: 'ejemplo-2',
    user_id: 'ejemplo',
    description: 'Ejemplo con fotografía.',
    media_type: 'image',
    media_url: sampleImage,
    thumbnail_url: null,
    visibility: 'public',
    likes_count: 37,
    comments_count: 4,
    created_at: new Date(now - 4 * 3600_000).toISOString(),
    updated_at: new Date(now).toISOString(),
    author: { id: 'zone', username: 'zone', display_name: 'ZONE', photo_url: sampleImage, is_verified: true },
  },
  {
    id: 'ejemplo-3',
    user_id: 'ejemplo',
    description: 'Ejemplo de video (se muestra la miniatura con el botón de reproducir).',
    media_type: 'video',
    media_url: null,
    thumbnail_url: sampleImage,
    visibility: 'public',
    likes_count: 1_200_000,
    comments_count: 15300,
    created_at: new Date(now - 3 * 86400_000).toISOString(),
    updated_at: new Date(now).toISOString(),
    author: { id: 'ejemplo', username: 'ejemplo', display_name: 'Ejemplo', photo_url: null, is_verified: false },
  },
];

export default function DesignGallery() {
  return (
    <Screen padded={false}>
      <Header title="Galería de diseño" />
      <ScrollView>
        <View style={styles.pad}>
          <FormNotice message="Contenido de ejemplo solo para revisar el diseño. No forma parte de la app." />
        </View>
        {examples.map((p, i) => (
          <PostCard key={p.id} post={p} liked={i === 0} saved={i === 1} />
        ))}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({ pad: { paddingHorizontal: spacing.lg } });
