// Fila de Momentos Únicos de Inicio.
import { useCallback, useEffect, useRef, useState } from 'react';
import { momentService, type MomentAuthor } from '@/services/momentService';

export function useMoments(userId: string | undefined) {
  const [authors, setAuthors] = useState<MomentAuthor[]>([]);
  const cleaned = useRef(false);

  const reload = useCallback(async () => {
    const r = await momentService.row();
    if (r.ok) setAuthors(r.data);
  }, []);

  useEffect(() => {
    if (!userId) return;
    void reload();
    if (!cleaned.current) {
      cleaned.current = true;
      void momentService.cleanupOwnFiles(userId);
    }
  }, [userId, reload]);

  const mine = authors.find((a) => a.author_id === userId);
  return { authors, mine, others: authors.filter((a) => a.author_id !== userId), reload };
}
