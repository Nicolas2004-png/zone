// Lista de notificaciones del usuario, al día en tiempo real.
import { useCallback, useEffect, useRef, useState } from 'react';
import { notificationService, type NotificationItem } from '@/services/notificationService';

export function useNotifications(userId: string | undefined) {
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string>();
  const [ended, setEnded] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const busy = useRef(false);

  const reload = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    const r = await notificationService.list();
    if (r.ok) {
      setItems(r.data);
      setEnded(r.data.length < 30);
      setError(undefined);
    } else if (!silent) setError(r.error);
    setLoading(false);
  }, []);

  useEffect(() => {
    if (!userId) return;
    void reload();
    const off = notificationService.subscribe(userId, () => {
      clearTimeout(timer.current);
      timer.current = setTimeout(() => void reload(true), 400);
    });
    return () => {
      clearTimeout(timer.current);
      off();
    };
  }, [userId, reload]);

  const loadMore = useCallback(async () => {
    if (busy.current || ended || items.length === 0) return;
    busy.current = true;
    const r = await notificationService.list(items[items.length - 1].created_at);
    if (r.ok) {
      setItems((list) => {
        const seen = new Set(list.map((x) => x.id));
        return [...list, ...r.data.filter((x) => !seen.has(x.id))];
      });
      if (r.data.length < 30) setEnded(true);
    }
    busy.current = false;
  }, [ended, items]);

  const markRead = useCallback((id: string) => {
    setItems((l) => l.map((n) => (n.id === id ? { ...n, is_read: true } : n)));
    void notificationService.markRead(id);
  }, []);

  const markAllRead = useCallback(() => {
    setItems((l) => l.map((n) => ({ ...n, is_read: true })));
    void notificationService.markAllRead();
  }, []);

  const remove = useCallback((id: string) => {
    setItems((l) => l.filter((n) => n.id !== id));
    void notificationService.remove(id);
  }, []);

  /** Quita de la lista (sin tocar el servidor): por ejemplo, tras aceptar una solicitud. */
  const drop = useCallback((id: string) => setItems((l) => l.filter((n) => n.id !== id)), []);

  return { items, loading, error, reload, loadMore, markRead, markAllRead, remove, drop, unread: items.filter((n) => !n.is_read).length };
}

/** Contador de no leídas para la campana (se actualiza solo y al volver a la pantalla). */
export function useUnreadCount(userId: string | undefined) {
  const [count, setCount] = useState(0);
  const refresh = useCallback(() => {
    void notificationService.unreadCount().then(setCount);
  }, []);

  useEffect(() => {
    if (!userId) return;
    refresh();
    return notificationService.subscribe(userId, refresh);
  }, [userId, refresh]);

  return { count, refresh };
}
