// Preferencias de notificaciones.
import { useEffect } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { Chip, Header, Screen, SettingsSection, ToggleRow, ZText } from '@/components';
import { spacing } from '@/theme';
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

const FROM = [1200, 1260, 1320, 1380, 0]; // 20:00 a 00:00
const TO = [300, 360, 420, 480, 540]; // 05:00 a 09:00
const hhmm = (m: number) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
const deviceOffset = () => -new Date().getTimezoneOffset();

export default function NotificationSettingsScreen() {
  const t = useT();
  const { settings: s, update } = useSettings();

  // El horario se guarda con la zona horaria de este celular; si cambia (un viaje), se actualiza sola.
  useEffect(() => {
    if (s.quiet_hours_enabled && s.quiet_utc_offset !== deviceOffset()) update('quiet_utc_offset', deviceOffset());
  }, [s.quiet_hours_enabled, s.quiet_utc_offset, update]);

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
      <SettingsSection title={t('Modo descanso')}>
        <ToggleRow
          label={t('Horario de descanso')}
          description={t('En estas horas no te llegan avisos al celular. Los verás al abrir la app.')}
          value={s.quiet_hours_enabled}
          onChange={(v) => {
            update('quiet_utc_offset', deviceOffset());
            update('quiet_hours_enabled', v);
          }}
          disabled={s.notify_paused}
        />
        {s.quiet_hours_enabled && !s.notify_paused && (
          <View style={styles.times}>
            <ZText variant="caption" color="textSecondary">
              {t('Desde')}
            </ZText>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
              {FROM.map((m) => (
                <Chip key={m} label={hhmm(m)} selected={s.quiet_start === m} onPress={() => update('quiet_start', m)} />
              ))}
            </ScrollView>
            <ZText variant="caption" color="textSecondary">
              {t('Hasta')}
            </ZText>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
              {TO.map((m) => (
                <Chip key={m} label={hhmm(m)} selected={s.quiet_end === m} onPress={() => update('quiet_end', m)} />
              ))}
            </ScrollView>
          </View>
        )}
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

const styles = StyleSheet.create({
  times: { paddingHorizontal: spacing.lg, paddingBottom: spacing.md, gap: spacing.sm },
  chips: { paddingVertical: spacing.xs },
});
