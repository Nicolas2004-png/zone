// Privacidad y seguridad.
import { router } from 'expo-router';
import { Header, RadioGroup, Screen, SettingsRow, SettingsSection, ToggleRow } from '@/components';
import { useSettings } from '@/context/SettingsContext';
import type { Audience } from '@/types';
import { useT } from '@/i18n/useT';

const AUDIENCE: { value: Audience; label: string }[] = [
  { value: 'everyone', label: 'Todos' },
  { value: 'followers', label: 'Solo personas que sigo' },
  { value: 'none', label: 'Nadie' },
];

export default function PrivacyScreen() {
  const t = useT();
  const { settings: s, update } = useSettings();

  return (
    <Screen scroll>
      <Header title={t('Privacidad')} />

      <SettingsSection title={t('Cuenta')}>
        <ToggleRow
          label={t('Cuenta privada')}
          description={t('Solo las personas que apruebes podrán ver tus publicaciones y seguidores.')}
          value={s.is_private}
          onChange={(v) => update('is_private', v)}
        />
        <SettingsRow icon="person-add-outline" label={t('Solicitudes de seguimiento')} onPress={() => router.push('/settings/requests')} />
        <SettingsRow icon="ban-outline" label={t('Cuentas bloqueadas')} onPress={() => router.push('/settings/blocked')} />
      </SettingsSection>

      <SettingsSection title={t('Actividad')}>
        <ToggleRow
          label={t('Mostrar estado en línea')}
          description={t('Si lo desactivas, tampoco verás el estado de los demás.')}
          value={s.show_online_status}
          onChange={(v) => update('show_online_status', v)}
        />
        <ToggleRow
          label={t('Confirmaciones de lectura')}
          description={t('Permite que otros vean cuándo leíste sus mensajes.')}
          value={s.read_receipts}
          onChange={(v) => update('read_receipts', v)}
        />
      </SettingsSection>

      <SettingsSection title={t('Quién puede enviarte mensajes')}>
        <RadioGroup options={AUDIENCE.map((o) => ({ ...o, label: t(o.label) }))} value={s.allow_messages_from} onChange={(v) => update('allow_messages_from', v)} />
      </SettingsSection>

      <SettingsSection title={t('Quién puede mencionarte')}>
        <RadioGroup options={AUDIENCE.map((o) => ({ ...o, label: t(o.label) }))} value={s.allow_mentions_from} onChange={(v) => update('allow_mentions_from', v)} />
      </SettingsSection>
    </Screen>
  );
}
