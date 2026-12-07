// Cliente único de Supabase para toda la app (configuración recomendada por Expo).
import 'expo-sqlite/localStorage/install';
import { AppState, Platform } from 'react-native';
import { createClient } from '@supabase/supabase-js';
import { SUPABASE_PUBLISHABLE_KEY, SUPABASE_URL } from '@/config/supabase';

/** false si todavía no se han puesto la URL y la clave del proyecto. */
export const isSupabaseConfigured = /^https:\/\/.+\.supabase\.co\/?$/.test(SUPABASE_URL) && SUPABASE_PUBLISHABLE_KEY.length > 20;

export const supabase = createClient(
  isSupabaseConfigured ? SUPABASE_URL : 'https://configura-supabase.supabase.co',
  isSupabaseConfigured ? SUPABASE_PUBLISHABLE_KEY : 'sin-configurar',
  {
    auth: {
      // Guarda la sesión en el celular para no tener que iniciar sesión cada vez.
      storage: Platform.OS === 'web' ? undefined : localStorage,
      autoRefreshToken: true,
      persistSession: true,
      detectSessionInUrl: false,
    },
  },
);

// Renueva el token solo mientras la app está abierta (ahorra batería y peticiones).
if (Platform.OS !== 'web') {
  AppState.addEventListener('change', (state) => {
    if (state === 'active') supabase.auth.startAutoRefresh();
    else supabase.auth.stopAutoRefresh();
  });
}
