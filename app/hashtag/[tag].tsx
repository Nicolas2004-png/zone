// Publicaciones de un hashtag (#tema).
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { EmptyState, Header, PostGrid, Screen, ZButton } from '@/components';
import { postService } from '@/services/postService';
import type { Post } from '@/types';
import { cleanTag } from '@/utils/hashtags';
import { useT } from '@/i18n/useT';
import { colors, spacing } from '@/theme';

export default function HashtagScreen() {
  const t = useT();
  const { tag: raw } = useLocalSearchParams<{ tag: string }>();
  const tag = cleanTag(decodeURIComponent(raw ?? ''));
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const [more, setMore] = useState(false);
  const [done, setDone] = useState(false);

  useEffect(() => {
    let alive = true;
    void postService.byHashtag(tag).then((p) => {
      if (!alive) return;
      setPosts(p);
      setDone(p.length < 15);
      setLoading(false);
    });
    return () => {
      alive = false;
    };
  }, [tag]);

  const loadMore = useCallback(async () => {
    const last = posts[posts.length - 1];
    if (!last || more || done) return;
    setMore(true);
    const p = await postService.byHashtag(tag, last.created_at);
    setPosts((cur) => [...cur, ...p.filter((x) => !cur.some((c) => c.id === x.id))]);
    setDone(p.length < 15);
    setMore(false);
  }, [posts, more, done, tag]);

  return (
    <Screen padded={false}>
      <Header title={`#${tag}`} />
      {loading ? (
        <ActivityIndicator color={colors.text} style={styles.loader} />
      ) : posts.length === 0 ? (
        <EmptyState icon="pricetag-outline" title={t('Aún no hay publicaciones')} message={t('Sé la primera persona en usar #{tag}.', { tag })} />
      ) : (
        <ScrollView showsVerticalScrollIndicator={false}>
          <PostGrid posts={posts} onPressPost={(p) => router.push(`/post/${p.id}`)} />
          {!done && <ZButton title={t('Ver más')} variant="outline" loading={more} onPress={loadMore} style={styles.more} />}
        </ScrollView>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  loader: { marginTop: spacing.xxl },
  more: { margin: spacing.lg },
});
