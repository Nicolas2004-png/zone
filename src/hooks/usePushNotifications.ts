// Registra el celular para recibir avisos y abre la pantalla correcta al tocar uno.
import { useEffect, useRef } from 'react';
import { Platform } from 'react-native';
import { router } from 'expo-router';
import * as Notifications from 'expo-notifications';
import { configureForegroundBehavior, pushService } from '@/services/pushService';
import { safePushUrl } from '@/utils/pushUrl';

if (Platform.OS !== 'web') configureForegroundBehavior();

export function usePushNotifications(signedIn: boolean) {
  const last = Notifications.useLastNotificationResponse();
  const handled = useRef<string>('');

  useEffect(() => {
    if (signedIn) void pushService.register();
  }, [signedIn]);

  useEffect(() => {
    if (!signedIn || !last) return;
    const key = `${last.notification.request.identifier}:${last.notification.date}`;
    if (handled.current === key) return;
    handled.current = key;
    const url = safePushUrl(last.notification.request.content.data?.url);
    if (!url) return;
    const timer = setTimeout(() => router.push(url as never), 400);
    return () => clearTimeout(timer);
  }, [signedIn, last]);
}
