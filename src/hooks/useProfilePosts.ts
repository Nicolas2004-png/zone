// Publicaciones de un perfil según la pestaña (todas, fotos, videos o guardados).
import { useCallback, useEffect, useRef, useState } from 'react';
import { postService } from '@/services/postService';
import type { Post } from '@/types';
import { postEvents } from '@/utils/postEvents';

export type ProfileTab = 'posts' | 'photos' | 'videos' | 'saved' | 'liked';
const PAGE = 30; // el servicio devuelve hasta 30 por página

export function useProfilePosts(userId: string | undefined, tab: ProfileTab, collectionId?: string) {
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(false);
  const [error, setError] = useState(false);
  const requestId = useRef(0);

  const fetchPage = useCallback(
    (cursor?: string) => {
      if (!userId) return Promise.resolve([] as Post[]);
      if (tab === 'saved') return postService.getSaved(userId, cursor, collectionId);
      if (tab === 'liked') return postService.getLiked(userId, cursor);
      const type = tab === 'photos' ? 'image' : tab === 'videos' ? 'video' : undefined;
      return postService.getByUser(userId, { type, cursor });
    },
    [tab, userId, collectionId],
  );

  const reload = useCallback(
    async (silent = false) => {
      const id = ++requestId.current;
      if (!silent) setLoading(true);
      try {
        const page = await fetchPage();
        if (id !== requestId.current) return;
        setPosts(page);
        setHasMore(page.length >= PAGE);
        setError(false);
      } catch {
        if (id === requestId.current && !silent) setError(true);
      } finally {
        if (id === requestId.current) setLoading(false);
      }
    },
    [fetchPage],
  );

  useEffect(
    () => postEvents.subscribe((u) => setPosts((list) => list.map((p) => (p.id === u.id ? { ...p, ...u, author: p.author } : p)))),
    [],
  );

  useEffect(() => {
    setPosts([]);
    void reload();
  }, [reload]);

  const loadMore = useCallback(async () => {
    if (loadingMore || !hasMore || !posts.length) return;
    setLoadingMore(true);
    const id = requestId.current;
    try {
      const page = await fetchPage(posts[posts.length - 1].created_at);
      if (id !== requestId.current) return;
      setPosts((old) => {
        const seen = new Set(old.map((p) => p.id));
        return [...old, ...page.filter((p) => !seen.has(p.id))];
      });
      setHasMore(page.length >= PAGE);
    } finally {
      setLoadingMore(false);
    }
  }, [fetchPage, hasMore, loadingMore, posts]);

  return { posts, loading, loadingMore, hasMore, error, reload, loadMore };
}
