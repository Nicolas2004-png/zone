// Preferencias del usuario compartidas por todas las pantallas de Configuración.
// Se cargan de Supabase al iniciar sesión y cada cambio se guarda al instante
// (se ve el cambio de inmediato y, si el guardado falla, se deshace).
import { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';

import { useAuth } from '@/context/AuthContext';
import { settingsService } from '@/services/settingsService';
import type { UserSettings } from '@/types';
import { ZAlert } from '@/components/ZAlert';
import { setLanguage, tr } from '@/i18n';
import { setTextScale } from '@/theme/textScale';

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
  notify_message_preview: true,
  notify_mentions: true,
  quiet_hours_enabled: false,
  quiet_start: 1320,
  quiet_end: 420,
  quiet_utc_offset: 0,
  sensitive_content_filter: true,
  autoplay_videos: 'wifi',
  interests: [],
  language: 'es',
  text_size: 'normal',
  reduce_motion: false,
};

type Ctx = {
  settings: UserSettings;
  loaded: boolean;
  update: <K extends keyof UserSettings>(key: K, value: UserSettings[K]) => void;
};

const SettingsContext = createContext<Ctx | null>(null);

export function SettingsProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const userId = user?.id;
  const [settings, setSettings] = useState<UserSettings>(DEFAULT_SETTINGS);
  const [loaded, setLoaded] = useState(false);
  const current = useRef(settings);
  current.current = settings;
  setTextScale(settings.text_size);
  setLanguage(settings.language); // antes de pintar los hijos, para que todos usen el idioma actual

  // Cargar al iniciar sesión; volver a valores por defecto al cerrarla.
  useEffect(() => {
    let cancelled = false;
    setLoaded(false);
    if (!userId) {
      setSettings(DEFAULT_SETTINGS);
      return;
    }
    settingsService.load(userId).then((s) => {
      if (cancelled) return;
      if (s) setSettings(s);
      setLoaded(true);
    });
    return () => { cancelled = true; };
  }, [userId]);

  const update = useCallback<Ctx['update']>((key, value) => {
    const previous = current.current[key];
    setSettings((s) => ({ ...s, [key]: value }));
    if (!userId) return;
    settingsService.save(userId, { [key]: value }).then((r) => {
      if (r.ok) return;
      setSettings((s) => ({ ...s, [key]: previous }));
      ZAlert.alert(tr('No se guardó'), r.error);
    });
  }, [userId]);

  const value = useMemo(() => ({ settings, loaded, update }), [settings, loaded, update]);
  return <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>;
}

export function useSettings(): Ctx {
  const ctx = useContext(SettingsContext);
  if (!ctx) throw new Error('useSettings debe usarse dentro de <SettingsProvider>');
  return ctx;
}
