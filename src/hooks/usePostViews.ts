// Registra qué publicaciones se ven en pantalla (una sola vez cada una, enviadas en grupo cada pocos segundos).
import { useEffect, useRef } from 'react';
type ViewToken = { item: unknown };
import { postService } from '@/services/postService';
import type { Post } from '@/types';

const VIEWABILITY = { itemVisiblePercentThreshold: 60, minimumViewTime: 800 };

export function usePostViews(myId: string | undefined) {
  const me = useRef(myId);
  me.current = myId;
  const seen = useRef(new Set<string>());
  const queue = useRef<string[]>([]);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const flush = useRef(() => {
    const ids = queue.current.splice(0, 30);
    if (ids.length) void postService.recordViews(ids);
    if (queue.current.length) timer.current = setTimeout(flush.current, 3000);
  });

  // FlatList exige que esta función no cambie entre renders, por eso vive en un ref.
  const onViewable = useRef(({ viewableItems }: { viewableItems: ViewToken[] }) => {
    for (const v of viewableItems) {
      const post = v.item as Post | undefined;
      if (!post?.id || post.user_id === me.current || seen.current.has(post.id)) continue;
      seen.current.add(post.id);
      queue.current.push(post.id);
    }
    clearTimeout(timer.current);
    timer.current = setTimeout(flush.current, 3000);
  });

  useEffect(() => () => clearTimeout(timer.current), []);

  return { onViewableItemsChanged: onViewable.current, viewabilityConfig: VIEWABILITY };
}
