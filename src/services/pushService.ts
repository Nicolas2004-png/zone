// Avisos push: pide permiso, obtiene el "token" de este celular y lo guarda en Supabase
// (migración 014). El envío lo hace el servidor; la app solo registra y recibe.
import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import Constants from 'expo-constants';
import { colors } from '@/theme';
import { isSupabaseConfigured, supabase } from '@/lib/supabase';

let currentToken: string | undefined;

/** Con la app abierta no mostramos banner (la app ya se actualiza sola en tiempo real). */
export function configureForegroundBehavior() {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: false,
      shouldShowList: false,
      shouldPlaySound: false,
      shouldSetBadge: false,
    }),
  });
}

export const pushService = {
  /** Pide permiso (solo si hace falta) y registra este celular. Nunca lanza errores. */
  async register(): Promise<void> {
    if (Platform.OS === 'web' || !isSupabaseConfigured) return;
    try {
      await Notifications.setNotificationChannelAsync('default', {
        name: 'ZONE',
        importance: Notifications.AndroidImportance.HIGH,
        lightColor: colors.accent,
        vibrationPattern: [0, 200, 100, 200],
      });
      let { status } = await Notifications.getPermissionsAsync();
      if (status !== 'granted') {
        const asked = await Notifications.requestPermissionsAsync();
        status = asked.status;
      }
      if (status !== 'granted') return;
      const projectId = Constants.expoConfig?.extra?.eas?.projectId as string | undefined;
      if (!projectId) return;
      const { data: token } = await Notifications.getExpoPushTokenAsync({ projectId });
      currentToken = token;
      await supabase.rpc('register_push_token', { p_token: token, p_platform: Platform.OS === 'ios' ? 'ios' : 'android' });
    } catch {
      // Expo Go, emulador o sin Google Play: simplemente no hay avisos push.
    }
  },

  /** Al cerrar sesión: este celular deja de recibir los avisos de esa cuenta. */
  async unregister(): Promise<void> {
    if (!currentToken) return;
    try {
      await supabase.rpc('unregister_push_token', { p_token: currentToken });
    } catch {
      // sin conexión: el token se moverá solo cuando entre otra cuenta
    }
    currentToken = undefined;
  },
};
