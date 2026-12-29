// Lógica del feed: carga, paginación, "tirar para refrescar", me gusta y guardados.
// Los cambios de me gusta / guardar se ven al instante y se deshacen si el servidor falla.
import { useCallback, useEffect, useRef, useState } from 'react';
import { postService, type FeedTab } from '@/services/postService';
import type { Post } from '@/types';
import { tr } from '@/i18n';
import { postEvents } from '@/utils/postEvents';

export function useFeed(tab: FeedTab, userId: string | undefined) {
  const [posts, setPosts] = useState<Post[]>([]);
  const [liked, setLiked] = useState<Set<string>>(new Set());
  const [saved, setSaved] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string>();
  const [ended, setEnded] = useState(false);
  const requestId = useRef(0); // descarta respuestas viejas (p. ej. al cambiar de pestaña)
  const busy = useRef(false);

  const fetchPage = useCallback(
    async (current: Post[]) => {
      const opts = tab === 'trending' ? { offset: current.length } : { cursor: current[current.length - 1]?.created_at };
      const page = await postService.getFeed(tab, opts);
      let likedIds = new Set<string>();
      let savedIds = new Set<string>();
      if (userId && page.length) {
        const ids = page.map((p) => p.id);
        [likedIds, savedIds] = await Promise.all([
          postService.getLikedIds(ids, userId),
          postService.getSavedIds(ids, userId),
        ]);
      }
      return { page, likedIds, savedIds };
    },
    [tab, userId],
  );

  /** Carga desde cero (primera vez, cambio de pestaña o tirar para refrescar). */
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
        setEnded(page.length === 0);
        setError(undefined);
      } catch {
        if (id !== requestId.current) return;
        if (mode !== 'silent') setError(tr('No se pudo cargar el feed. Revisa tu conexión.'));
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

  // Si una publicación se edita en otra pantalla, se actualiza aquí.
  useEffect(
    () => postEvents.subscribe((u) => setPosts((list) => list.map((p) => (p.id === u.id ? { ...p, ...u, author: p.author } : p)))),
    [],
  );

  const patch = (postId: string, fn: (p: Post) => Post) =>
    setPosts((list) => list.map((p) => (p.id === postId ? fn(p) : p)));

  const toggleLike = useCallback(
    async (post: Post) => {
      if (!userId) return;
      const wasLiked = liked.has(post.id);
      const apply = (on: boolean) => {
        setLiked((s) => {
          const n = new Set(s);
          if (on) n.add(post.id);
          else n.delete(post.id);
          return n;
        });
        patch(post.id, (p) => ({ ...p, likes_count: Math.max(0, p.likes_count + (on ? 1 : -1)) }));
      };
      apply(!wasLiked);
      const r = wasLiked ? await postService.unlike(post.id, userId) : await postService.like(post.id, userId);
      if (!r.ok) apply(wasLiked);
    },
    [liked, userId],
  );

  const toggleSave = useCallback(
    async (post: Post) => {
      if (!userId) return;
      const wasSaved = saved.has(post.id);
      const apply = (on: boolean) =>
        setSaved((s) => {
          const n = new Set(s);
          if (on) n.add(post.id);
          else n.delete(post.id);
          return n;
        });
      apply(!wasSaved);
      const r = wasSaved ? await postService.unsave(post.id, userId) : await postService.save(post.id, userId);
      if (!r.ok) apply(wasSaved);
    },
    [saved, userId],
  );

  const remove = useCallback(async (post: Post) => {
    const r = await postService.deletePost(post.id);
    if (r.ok) setPosts((list) => list.filter((p) => p.id !== post.id));
    return r;
  }, []);

  return { posts, liked, saved, loading, refreshing, loadingMore, error, reload, loadMore, toggleLike, toggleSave, remove };
}
