// Explorar: buscar personas y publicaciones, filtrar por tipo y temas de interés.
// Busca personas por @usuario o nombre, y publicaciones por texto. Sin búsqueda: personas sugeridas y lo más popular.
import { useEffect, useState } from 'react';
import { Pressable } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { ActivityIndicator, ScrollView, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { Chip, EmptyState, PostGrid, Screen, SearchBar, UserRow, ZText } from '@/components';
import { useAuth } from '@/context/AuthContext';
import { postService } from '@/services/postService';
import { profileService, type PersonResult } from '@/services/profileService';
import type { Post } from '@/types';
import { colors, spacing, iconMuted } from '@/theme';
import { TOPICS } from '@/constants/topics';
import { pushRecent, recentSearches } from '@/utils/recentSearches';
import { useT } from '@/i18n/useT';

type Filter = 'all' | 'people' | 'photos' | 'videos' | 'popular';

const FILTERS: { key: Filter; label: string }[] = [
  { key: 'all', label: 'Todo' },
  { key: 'people', label: 'Personas' },
  { key: 'photos', label: 'Fotos' },
  { key: 'videos', label: 'Videos' },
  { key: 'popular', label: 'Popular' },
];

export default function ExploreScreen() {
  const t = useT();
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<Filter>('all');
  const [topic, setTopic] = useState<string | null>(null);
  const { user } = useAuth();
  const userId = user?.id;
  const [people, setPeople] = useState<PersonResult[]>([]);
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [tags, setTags] = useState<{ tag: string; posts_count: number }[]>([]);

  const [recent, setRecent] = useState<string[]>(() => recentSearches.get());
  const [foundTags, setFoundTags] = useState<{ tag: string; posts_count: number }[]>([]);

  // "@ana" busca solo personas; "#viaje" busca solo temas y sus publicaciones.
  const raw = query.trim();
  const mode: 'people' | 'tags' | 'all' = raw.startsWith('@') ? 'people' : raw.startsWith('#') ? 'tags' : 'all';
  const clean = raw.replace(/^[@#]+/, '').trim();
  const term = clean || topic || '';
  const showPeople = mode !== 'tags' && (filter === 'all' || filter === 'people' || mode === 'people');
  const showPosts = mode !== 'people' && filter !== 'people';

  useEffect(() => {
    void postService.trendingHashtags().then(setTags);
  }, []);

  // Busca 0,4 s después de dejar de escribir (para no consultar con cada letra).
  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    const timer = setTimeout(async () => {
      try {
        const type = filter === 'photos' ? 'image' : filter === 'videos' ? 'video' : undefined;
        const [p, g] = await Promise.all([
          showPeople
            ? term
              ? profileService.search(term)
              : userId
                ? profileService.suggested(userId, 20)
                : Promise.resolve([])
            : Promise.resolve([]),
          showPosts ? postService.explore({ term, type }) : Promise.resolve([]),
        ]);
        const tg = raw.length > 0 && mode !== 'people' ? await postService.searchHashtags(clean, 6) : [];
        if (cancelled) return;
        setFoundTags(tg);
        setPeople(p);
        setPosts(g);
        setError(false);
      } catch {
        if (!cancelled) setError(true);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }, term ? 400 : 0);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [term, filter, userId, showPeople, showPosts, mode]); // eslint-disable-line react-hooks/exhaustive-deps

  const remember = () => {
    const next = pushRecent(recent, raw);
    if (next !== recent) {
      setRecent(next);
      recentSearches.save(next);
    }
  };

  return (
    <Screen padded={false}>
      <View style={styles.top}>
        <ZText variant="title" style={styles.title}>
          {t('Explorar')}
        </ZText>
        <SearchBar
          placeholder={t('Buscar personas, #temas o publicaciones...')}
          value={query}
          onChangeText={setQuery}
          onClear={() => setQuery('')}
          onSubmitEditing={remember}
        />
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.chipsScroll}
        contentContainerStyle={styles.chips}
      >
        {FILTERS.map((f) => (
          <Chip key={f.key} label={t(f.label)} selected={filter === f.key} onPress={() => setFilter(f.key)} />
        ))}
      </ScrollView>

      <ScrollView showsVerticalScrollIndicator={false}>
        {!raw && recent.length > 0 && (
          <>
            <View style={styles.recentHead}>
              <ZText variant="heading">{t('Búsquedas recientes')}</ZText>
              <Pressable
                onPress={() => {
                  setRecent([]);
                  recentSearches.save([]);
                }}
                hitSlop={10}
                accessibilityRole="button"
              >
                <ZText variant="caption" color="accent">
                  {t('Borrar')}
                </ZText>
              </Pressable>
            </View>
            {recent.map((r) => (
              <Pressable key={r} style={styles.recentRow} onPress={() => setQuery(r)} accessibilityRole="button">
                <Ionicons name="time-outline" size={20} color={iconMuted} />
                <ZText style={styles.recentText} numberOfLines={1}>
                  {r}
                </ZText>
              </Pressable>
            ))}
          </>
        )}
        {foundTags.length > 0 && !!raw && (
          <>
            <ZText variant="heading" style={styles.section}>
              {t('Temas')}
            </ZText>
            <View style={styles.topics}>
              {foundTags.map((x) => (
                <View key={x.tag} style={styles.topicItem}>
                  <Chip
                    label={`#${x.tag} · ${x.posts_count}`}
                    onPress={() => {
                      remember();
                      router.push(`/hashtag/${encodeURIComponent(x.tag)}`);
                    }}
                  />
                </View>
              ))}
            </View>
          </>
        )}
        {tags.length > 0 && !term && (
          <>
            <ZText variant="heading" style={styles.section}>
              {t('Tendencias de la semana')}
            </ZText>
            <View style={styles.topics}>
              {tags.map((x) => (
                <View key={x.tag} style={styles.topicItem}>
                  <Chip label={`#${x.tag}`} onPress={() => router.push(`/hashtag/${encodeURIComponent(x.tag)}`)} />
                </View>
              ))}
            </View>
          </>
        )}
        {!raw && (
          <ZText variant="heading" style={styles.section}>
            {t('Temas')}
          </ZText>
        )}
        <View style={styles.topics}>
          {!raw && TOPICS.map((tp) => (
            <View key={tp} style={styles.topicItem}>
              <Chip label={t(tp)} selected={topic === tp} onPress={() => setTopic(topic === tp ? null : tp)} />
            </View>
          ))}
        </View>

        {loading ? (
          <ActivityIndicator color={colors.text} style={styles.loader} />
        ) : error ? (
          <EmptyState icon="cloud-offline-outline" title={t('No se pudo cargar')} message={t('Revisa tu conexión e inténtalo de nuevo.')} />
        ) : (
          <>
            {showPeople && people.length > 0 && (
              <>
                <ZText variant="heading" style={styles.section}>
                  {term ? t('Personas') : t('Personas sugeridas')}
                </ZText>
                {people.map((p) => (
                  <UserRow
                    key={p.id}
                    user={p}
                    onPress={() => {
                      remember();
                      router.push(`/user/${p.username}`);
                    }}
                  />
                ))}
              </>
            )}
            {showPosts && posts.length > 0 && (
              <>
                <ZText variant="heading" style={styles.section}>
                  {term ? t('Publicaciones') : t('Popular')}
                </ZText>
                <PostGrid posts={posts} onPressPost={(p) => router.push(`/post/${p.id}`)} />
              </>
            )}
            {people.length === 0 && posts.length === 0 && foundTags.length === 0 && (
              term ? (
                <EmptyState icon="search-outline" title={t('Sin resultados')} message={t('No encontramos nada para "{term}".', { term })} />
              ) : (
                <EmptyState
                  icon="compass-outline"
                  title={t('Descubre ZONE')}
                  message={t('Aquí verás personas sugeridas y el contenido más popular cuando la comunidad empiece a publicar.')}
                />
              )
            )}
          </>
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
  recentHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: spacing.lg, marginTop: spacing.sm, marginBottom: spacing.sm },
  recentRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingHorizontal: spacing.lg, paddingVertical: spacing.md },
  recentText: { flex: 1 },
  loader: { marginVertical: spacing.xxl },
});
