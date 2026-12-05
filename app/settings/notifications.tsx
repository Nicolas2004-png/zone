// Preferencias de notificaciones.
import { Header, Screen, SettingsSection, ToggleRow } from '@/components';
import { useSettings } from '@/context/SettingsContext';
import type { UserSettings } from '@/types';

type NotifyKey = Extract<keyof UserSettings, `notify_${string}`>;

const ITEMS: { key: Exclude<NotifyKey, 'notify_paused'>; label: string }[] = [
  { key: 'notify_likes', label: 'Me gusta' },
  { key: 'notify_comments', label: 'Comentarios' },
  { key: 'notify_follows', label: 'Nuevos seguidores' },
  { key: 'notify_follow_requests', label: 'Solicitudes de seguimiento' },
  { key: 'notify_messages', label: 'Mensajes' },
  { key: 'notify_mentions', label: 'Menciones' },
];

export default function NotificationSettingsScreen() {
  const { settings: s, update } = useSettings();

  return (
    <Screen scroll>
      <Header title="Notificaciones" />
      <SettingsSection>
        <ToggleRow
          label="Pausar todas"
          description="No recibirás notificaciones push hasta que lo desactives."
          value={s.notify_paused}
          onChange={(v) => update('notify_paused', v)}
        />
      </SettingsSection>
      <SettingsSection title="Avisarme de">
        {ITEMS.map((i) => (
          <ToggleRow
            key={i.key}
            label={i.label}
            value={s[i.key]}
            onChange={(v) => update(i.key, v)}
            disabled={s.notify_paused}
          />
        ))}
      </SettingsSection>
    </Screen>
  );
}
