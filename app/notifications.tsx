import { Header, PhasePlaceholder, Screen } from '@/components';

export default function NotificationsScreen() {
  return (
    <Screen>
      <Header title="Notificaciones" />
      <PhasePlaceholder title="Notificaciones" icon="notifications-outline" phase={10} />
    </Screen>
  );
}
