// Bandeja de entrada: conversaciones del usuario, al día en tiempo real.
import { useCallback, useEffect, useRef, useState } from 'react';
import { messageService } from '@/services/messageService';
import type { ConversationPreview } from '@/types';

export function useInbox(userId: string | undefined) {
  const [conversations, setConversations] = useState<ConversationPreview[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string>();
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const reload = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    const r = await messageService.listConversations();
    if (r.ok) {
      setConversations(r.data);
      setError(undefined);
    } else if (!silent) setError(r.error);
    setLoading(false);
  }, []);

  useEffect(() => {
    if (!userId) return;
    void reload();
    // Varios eventos seguidos se juntan en una sola recarga (0,4 s)
    const off = messageService.subscribeInbox(userId, () => {
      clearTimeout(timer.current);
      timer.current = setTimeout(() => void reload(true), 400);
    });
    return () => {
      clearTimeout(timer.current);
      off();
    };
  }, [userId, reload]);

  return { conversations, loading, error, reload };
}
