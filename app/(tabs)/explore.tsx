// Explorar: buscar personas y publicaciones, filtrar por tipo y temas de interés.
// FASE 4: diseño. FASE 8: búsqueda real de usuarios y contenido.
import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { Chip, EmptyState, Screen, SearchBar, ZText } from '@/components';
import { spacing } from '@/theme';
import { TOPICS } from '@/constants/topics';

type Filter = 'all' | 'people' | 'photos' | 'videos' | 'popular';

const FILTERS: { key: Filter; label: string }[] = [
  { key: 'all', label: 'Todo' },
  { key: 'people', label: 'Personas' },
  { key: 'photos', label: 'Fotos' },
  { key: 'videos', label: 'Videos' },
  { key: 'popular', label: 'Popular' },
];

export default function ExploreScreen() {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<Filter>('all');
  const [topic, setTopic] = useState<string | null>(null);

  return (
    <Screen padded={false}>
      <View style={styles.top}>
        <ZText variant="title" style={styles.title}>
          Explorar
        </ZText>
        <SearchBar placeholder="Buscar personas o publicaciones..." value={query} onChangeText={setQuery} onClear={() => setQuery('')} />
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.chipsScroll}
        contentContainerStyle={styles.chips}
      >
        {FILTERS.map((f) => (
          <Chip key={f.key} label={f.label} selected={filter === f.key} onPress={() => setFilter(f.key)} />
        ))}
      </ScrollView>

      <ScrollView showsVerticalScrollIndicator={false}>
        <ZText variant="heading" style={styles.section}>
          Temas de interés
        </ZText>
        <View style={styles.topics}>
          {TOPICS.map((t) => (
            <View key={t} style={styles.topicItem}>
              <Chip label={t} selected={topic === t} onPress={() => setTopic(topic === t ? null : t)} />
            </View>
          ))}
        </View>

        {query ? (
          <EmptyState icon="search-outline" title="Sin resultados" message={`No encontramos nada para "${query}".`} />
        ) : (
          <EmptyState
            icon="compass-outline"
            title="Descubre ZONE"
            message="Aquí verás personas sugeridas y el contenido más popular cuando la comunidad empiece a publicar."
          />
        )}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  top: { paddingHorizontal: spacing.lg, paddingTop: spacing.sm },
  title: { marginBottom: spacing.md },
  chipsScroll: { flexGrow: 0 },
  chips: { paddingHorizontal: spacing.lg, paddingVertical: spacing.md },
  section: { paddingHorizontal: spacing.lg, marginTop: spacing.sm, marginBottom: spacing.md },
  topics: { flexDirection: 'row', flexWrap: 'wrap', paddingHorizontal: spacing.lg },
  topicItem: { marginBottom: spacing.sm },
});
