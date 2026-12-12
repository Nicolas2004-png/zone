// Avisa al servidor que estoy en línea mientras la app está abierta (cada minuto) y que me fui al cerrarla.
// El servidor respeta el ajuste "Mostrar estado en línea" (migración 011).
import { useEffect } from 'react';
import { AppState } from 'react-native';
import { isSupabaseConfigured, supabase } from '@/lib/supabase';

const HEARTBEAT_MS = 60 * 1000;

export function usePresence(active: boolean) {
  useEffect(() => {
    if (!active || !isSupabaseConfigured) return;
    const send = (online: boolean) => {
      void supabase.rpc('set_presence', { p_online: online }).then(() => {}, () => {});
    };
    let timer: ReturnType<typeof setInterval> | undefined;
    const start = () => {
      send(true);
      clearInterval(timer);
      timer = setInterval(() => send(true), HEARTBEAT_MS);
    };
    const stop = () => {
      clearInterval(timer);
      timer = undefined;
      send(false);
    };
    if (AppState.currentState === 'active') start();
    const sub = AppState.addEventListener('change', (s) => (s === 'active' ? start() : stop()));
    return () => {
      sub.remove();
      if (timer) stop();
    };
  }, [active]);
}
