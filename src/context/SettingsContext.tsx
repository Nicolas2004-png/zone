// Preferencias del usuario compartidas por todas las pantallas de Configuración.
// FASE 4: se guardan en memoria mientras la app está abierta.
// FASE 11: se cargan y guardan en Supabase (tabla user_settings) para que
// se mantengan al cerrar y volver a abrir la app.
import { createContext, ReactNode, useCallback, useContext, useMemo, useState } from 'react';
import type { UserSettings } from '@/types';

export const DEFAULT_SETTINGS: UserSettings = {
  is_private: false,
  show_online_status: true,
  read_receipts: true,
  allow_messages_from: 'everyone',
  allow_mentions_from: 'everyone',
  notify_paused: false,
  notify_likes: true,
  notify_comments: true,
  notify_follows: true,
  notify_follow_requests: true,
  notify_messages: true,
  notify_mentions: true,
  sensitive_content_filter: true,
  autoplay_videos: 'wifi',
  interests: [],
  language: 'es',
  text_size: 'normal',
  reduce_motion: false,
};

type Ctx = {
  settings: UserSettings;
  update: <K extends keyof UserSettings>(key: K, value: UserSettings[K]) => void;
};

const SettingsContext = createContext<Ctx | null>(null);

export function SettingsProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<UserSettings>(DEFAULT_SETTINGS);

  const update = useCallback<Ctx['update']>((key, value) => {
    setSettings((s) => ({ ...s, [key]: value }));
    // FASE 11: settingsService.update(userId, { [key]: value })
  }, []);

  const value = useMemo(() => ({ settings, update }), [settings, update]);
  return <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>;
}

export function useSettings(): Ctx {
  const ctx = useContext(SettingsContext);
  if (!ctx) throw new Error('useSettings debe usarse dentro de <SettingsProvider>');
  return ctx;
}
