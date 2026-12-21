// Lógica del feed de la Zona de confort: carga por categoría, paginación, me gusta y guardados.
import { useCallback, useEffect, useRef, useState } from 'react';
import { postService } from '@/services/postService';
import type { ComfortCategory, Post } from '@/types';
import { tr } from '@/i18n';

export function useComfort(
  category: ComfortCategory | undefined,
  userId: string | undefined,
  opts: { challengeId?: string; top?: boolean } = {},
) {
  const { challengeId, top } = opts;
  const [posts, setPosts] = useState<Post[]>([]);
  const [liked, setLiked] = useState<Set<string>>(new Set());
  const [saved, setSaved] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string>();
  const [ended, setEnded] = useState(false);
  const requestId = useRef(0);
  const busy = useRef(false);

  const fetchPage = useCallback(
    async (current: Post[]) => {
      const page = await postService.getComfort({ category, challengeId, top, cursor: current[current.length - 1]?.created_at });
      let likedIds = new Set<string>();
      let savedIds = new Set<string>();
      if (userId && page.length) {
        const ids = page.map((p) => p.id);
        [likedIds, savedIds] = await Promise.all([postService.getLikedIds(ids, userId), postService.getSavedIds(ids, userId)]);
      }
      return { page, likedIds, savedIds };
    },
    [category, userId, challengeId, top],
  );

  const reload = useCallback(
    async (mode: 'initial' | 'refresh' | 'silent' = 'initial') => {
      const id = ++requestId.current;
      busy.current = false;
      if (mode === 'initial') setLoading(true);
      if (mode === 'refresh') setRefreshing(true);
      try {
        const { page, likedIds, savedIds } = await fetchPage([]);
        if (id !== requestId.current) return;
        setPosts(page);
        setLiked(likedIds);
        setSaved(savedIds);
        setEnded(page.length === 0 || !!top);
        setError(undefined);
      } catch {
        if (id !== requestId.current) return;
        if (mode !== 'silent') setError(tr('No se pudo cargar. Revisa tu conexión.'));
      } finally {
        if (id === requestId.current) {
          setLoading(false);
          setRefreshing(false);
        }
      }
    },
    [fetchPage],
  );

  useEffect(() => {
    setPosts([]);
    setEnded(false);
    void reload('initial');
  }, [reload]);

  const loadMore = useCallback(async () => {
    if (busy.current || ended || loading || refreshing || !posts.length) return;
    busy.current = true;
    setLoadingMore(true);
    const id = requestId.current;
    try {
      const { page, likedIds, savedIds } = await fetchPage(posts);
      if (id !== requestId.current) return;
      setPosts((old) => {
        const seen = new Set(old.map((p) => p.id));
        return [...old, ...page.filter((p) => !seen.has(p.id))];
      });
      setLiked((s) => new Set([...s, ...likedIds]));
      setSaved((s) => new Set([...s, ...savedIds]));
      if (page.length === 0) setEnded(true);
    } catch {
      /* se reintenta al seguir bajando */
    } finally {
      busy.current = false;
      setLoadingMore(false);
    }
  }, [ended, fetchPage, loading, posts, refreshing]);

  const toggleLike = useCallback(
    async (post: Post) => {
      if (!userId) return;
      const was = liked.has(post.id);
      const apply = (on: boolean) => {
        setLiked((s) => {
          const n = new Set(s);
          if (on) n.add(post.id);
          else n.delete(post.id);
          return n;
        });
        setPosts((l) => l.map((p) => (p.id === post.id ? { ...p, likes_count: Math.max(0, p.likes_count + (on ? 1 : -1)) } : p)));
      };
      apply(!was);
      const r = was ? await postService.unlike(post.id, userId) : await postService.like(post.id, userId);
      if (!r.ok) apply(was);
    },
    [liked, userId],
  );

  const toggleSave = useCallback(
    async (post: Post) => {
      if (!userId) return;
      const was = saved.has(post.id);
      const apply = (on: boolean) =>
        setSaved((s) => {
          const n = new Set(s);
          if (on) n.add(post.id);
          else n.delete(post.id);
          return n;
        });
      apply(!was);
      const r = was ? await postService.unsave(post.id, userId) : await postService.save(post.id, userId);
      if (!r.ok) apply(was);
    },
    [saved, userId],
  );

  const remove = useCallback(async (post: Post) => {
    const r = await postService.deletePost(post.id);
    if (r.ok) setPosts((l) => l.filter((p) => p.id !== post.id));
    return r;
  }, []);

  return { posts, liked, saved, loading, refreshing, loadingMore, error, reload, loadMore, toggleLike, toggleSave, remove };
}
