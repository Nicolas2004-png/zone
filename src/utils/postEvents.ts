// Aviso interno: cuando una publicación se edita, las listas abiertas (feed, perfil) la actualizan al instante.
import type { Post } from '@/types';

type Listener = (post: Post) => void;
const listeners = new Set<Listener>();

export const postEvents = {
  subscribe(fn: Listener): () => void {
    listeners.add(fn);
    return () => {
      listeners.delete(fn);
    };
  },
  emitUpdated(post: Post): void {
    listeners.forEach((fn) => fn(post));
  },
};
