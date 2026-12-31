// Layout raíz: carga fuentes, sesión y preferencias, y protege las rutas:
// - Sin sesión: solo bienvenida, login, registro, recuperar y verificar.
// - Con sesión: el resto de la app.
import { useEffect, useState } from 'react';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as SplashScreen from 'expo-splash-screen';
import { useFonts } from 'expo-font';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { Poppins_500Medium, Poppins_600SemiBold, Poppins_700Bold, Poppins_800ExtraBold } from '@expo-google-fonts/poppins';
import { colors, isLight } from '@/theme';
import { ZAlertHost } from '@/components/ZAlert';
import { UpdateGate } from '@/components/UpdateGate';
import { ConsentGate } from '@/components/ConsentGate';
import { consent } from '@/utils/consent';
import { AuthProvider, useAuth } from '@/context/AuthContext';
import { usePresence } from '@/hooks/usePresence';
import { usePushNotifications } from '@/hooks/usePushNotifications';
import { SettingsProvider, useSettings } from '@/context/SettingsContext';

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    Poppins_500Medium,
    Poppins_600SemiBold,
    Poppins_700Bold,
    Poppins_800ExtraBold,
  });

  if (!fontsLoaded && !fontError) return null;

  return (
    <SafeAreaProvider style={{ backgroundColor: colors.background }}>
      <AuthProvider>
        <SettingsProvider>
          <StatusBar style={isLight ? 'dark' : 'light'} />
          <RootNavigator />
          <ZAlertHost />
        </SettingsProvider>
      </AuthProvider>
    </SafeAreaProvider>
  );
}

function RootNavigator() {
  const { session, initializing } = useAuth();
  const { settings } = useSettings();
  const reduce = settings.reduce_motion;
  const signedIn = !!session;
  usePresence(signedIn);
  usePushNotifications(signedIn);
  const [accepted, setAccepted] = useState(() => consent.isAccepted());

  useEffect(() => {
    if (!initializing) SplashScreen.hideAsync();
  }, [initializing]);

  if (initializing) return null;

  // Sin aceptar las condiciones y el tratamiento de datos no se entra a ZONE.
  if (!accepted) {
    return (
      <ConsentGate
        onAccept={() => {
          consent.accept();
          setAccepted(true);
        }}
      />
    );
  }

  return (
    <>
      <UpdateGate enabled={signedIn} />
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: colors.background },
        animation: reduce ? 'none' : 'slide_from_right',
        animationDuration: 260,
      }}
    >
      <Stack.Screen name="index" options={{ animation: reduce ? 'none' : 'fade' }} />

      <Stack.Protected guard={!signedIn}>
        <Stack.Screen name="(auth)" options={{ animation: reduce ? 'none' : 'fade' }} />
      </Stack.Protected>

      <Stack.Protected guard={signedIn}>
        <Stack.Screen name="(tabs)" options={{ animation: reduce ? 'none' : 'fade' }} />
        <Stack.Screen name="settings" />
        <Stack.Screen name="comfort/new" options={{ animation: reduce ? 'none' : 'slide_from_bottom' }} />
        <Stack.Screen name="chat/[id]" />
        <Stack.Screen name="challenge/[id]" />
        <Stack.Screen name="hashtag/[tag]" />
        <Stack.Screen name="badges/[username]" />
        <Stack.Screen name="post-stats/[id]" />
        <Stack.Screen name="assistant" />
        <Stack.Screen name="edit-post/[id]" options={{ animation: reduce ? 'none' : 'slide_from_bottom' }} />
        <Stack.Screen name="moments/new" options={{ animation: reduce ? 'none' : 'slide_from_bottom' }} />
        <Stack.Screen name="moments/[userId]" options={{ animation: reduce ? 'none' : 'fade' }} />
        <Stack.Screen name="messages/new" options={{ animation: reduce ? 'none' : 'slide_from_bottom' }} />
        <Stack.Screen name="messages/group" />
        <Stack.Screen name="user/[username]" />
        <Stack.Screen name="follows/[username]" />
        <Stack.Screen name="post/[id]" />
        <Stack.Screen name="report" options={{ animation: reduce ? 'none' : 'slide_from_bottom' }} />
      </Stack.Protected>
    </Stack>
    </>
  );
}
