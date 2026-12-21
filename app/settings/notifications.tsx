// Preferencias de notificaciones.
import { Header, Screen, SettingsSection, ToggleRow } from '@/components';
import { useSettings } from '@/context/SettingsContext';
import type { UserSettings } from '@/types';
import { useT } from '@/i18n/useT';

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
  const t = useT();
  const { settings: s, update } = useSettings();

  return (
    <Screen scroll>
      <Header title={t('Notificaciones')} />
      <SettingsSection>
        <ToggleRow
          label={t('Pausar todas')}
          description={t('No recibirás avisos nuevos hasta que lo desactives.')}
          value={s.notify_paused}
          onChange={(v) => update('notify_paused', v)}
        />
      </SettingsSection>
      <SettingsSection title={t('Avisarme de')}>
        {ITEMS.map((i) => (
          <ToggleRow
            key={i.key}
            label={t(i.label)}
            value={s[i.key]}
            onChange={(v) => update(i.key, v)}
            disabled={s.notify_paused}
          />
        ))}
      </SettingsSection>
      <SettingsSection title={t('Privacidad de los avisos')}>
        <ToggleRow
          label={t('Mostrar el texto del mensaje')}
          description={t('Si lo apagas, el aviso dice solo "Nuevo mensaje" y nadie lo lee en tu pantalla bloqueada.')}
          value={s.notify_message_preview}
          onChange={(v) => update('notify_message_preview', v)}
          disabled={s.notify_paused || !s.notify_messages}
        />
      </SettingsSection>
    </Screen>
  );
}
