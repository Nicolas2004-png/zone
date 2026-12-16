// Configuración de cuenta: correo y cambio de contraseña.
// Datos reales de la sesión y cambio de contraseña con Supabase Auth.
import { useState } from 'react';
import { StyleSheet } from 'react-native';
import { FormNotice, Header, Screen, SettingsRow, SettingsSection, ZButton, ZInput, ZText } from '@/components';
import { spacing } from '@/theme';
import { dateLocale } from '@/i18n';
import { validateLoginPassword, validatePassword, validatePasswordMatch } from '@/utils/validation';
import { useAuth } from '@/context/AuthContext';
import { authService } from '@/services/authService';
import { useT } from '@/i18n/useT';

type Errors = { current?: string; next?: string; confirm?: string };

export default function AccountScreen() {
  const t = useT();
  const { user } = useAuth();
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [confirm, setConfirm] = useState('');
  const [errors, setErrors] = useState<Errors>({});
  const [result, setResult] = useState<{ ok: boolean; message: string }>();
  const [loading, setLoading] = useState(false);

  const changePassword = async () => {
    const e: Errors = {
      current: validateLoginPassword(current),
      next: validatePassword(next),
      confirm: validatePasswordMatch(next, confirm),
    };
    if (!e.next && current && current === next) e.next = t('La nueva contraseña debe ser diferente');
    setErrors(e);
    setResult(undefined);
    if (Object.values(e).some(Boolean) || !user?.email) return;
    setLoading(true);
    const res = await authService.changePassword(user.email, current, next);
    setLoading(false);
    if (!res.ok) return setResult({ ok: false, message: t(res.error) });
    setCurrent('');
    setNext('');
    setConfirm('');
    setResult({ ok: true, message: t('Contraseña actualizada correctamente.') });
  };

  return (
    <Screen scroll keyboard>
      <Header title={t('Cuenta')} />

      <SettingsSection title={t('Datos de la cuenta')}>
        <SettingsRow icon="mail-outline" label={t('Correo')} value={user?.email ?? ''} chevron={false} />
        <SettingsRow
          icon="calendar-outline"
          label={t('Miembro desde')}
          value={user ? new Date(user.created_at).toLocaleDateString(dateLocale(), { day: 'numeric', month: 'long', year: 'numeric' }) : ''}
          chevron={false}
        />
      </SettingsSection>

      <SettingsSection title={t('Cambiar contraseña')}>
        <ZText variant="caption" color="textSecondary" style={styles.help}>
          {t('Usa al menos 8 caracteres con letras y números.')}
        </ZText>
        <ZInput
          icon="lock-closed-outline"
          placeholder={t('Contraseña actual')}
          password
          value={current}
          onChangeText={setCurrent}
          error={errors.current ? t(errors.current) : undefined}
        />
        <ZInput
          icon="key-outline"
          placeholder={t('Nueva contraseña')}
          password
          value={next}
          onChangeText={setNext}
          error={errors.next ? t(errors.next) : undefined}
        />
        <ZInput
          icon="key-outline"
          placeholder={t('Repite la nueva contraseña')}
          password
          value={confirm}
          onChangeText={setConfirm}
          error={errors.confirm ? t(errors.confirm) : undefined}
        />
        {!!result && <FormNotice tone={result.ok ? 'success' : 'error'} message={result.message} />}
        <ZButton title={t('Actualizar contraseña')} onPress={changePassword} loading={loading} style={styles.button} />
      </SettingsSection>
    </Screen>
  );
}

const styles = StyleSheet.create({
  help: { marginBottom: spacing.md },
  button: { marginTop: spacing.sm, marginBottom: spacing.xxl },
});
