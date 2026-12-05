// Configuración de cuenta: correo y cambio de contraseña.
// FASE 5: datos reales de la sesión y cambio de contraseña con Supabase Auth.
import { useState } from 'react';
import { StyleSheet } from 'react-native';
import { FormNotice, Header, Screen, SettingsRow, SettingsSection, ZButton, ZInput, ZText } from '@/components';
import { spacing } from '@/theme';
import { validateLoginPassword, validatePassword, validatePasswordMatch } from '@/utils/validation';

type Errors = { current?: string; next?: string; confirm?: string };

export default function AccountScreen() {
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [confirm, setConfirm] = useState('');
  const [errors, setErrors] = useState<Errors>({});
  const [notice, setNotice] = useState<string>();

  const changePassword = () => {
    const e: Errors = {
      current: validateLoginPassword(current),
      next: validatePassword(next),
      confirm: validatePasswordMatch(next, confirm),
    };
    if (!e.next && current && current === next) e.next = 'La nueva contraseña debe ser diferente';
    setErrors(e);
    if (Object.values(e).some(Boolean)) return;
    setNotice('El cambio de contraseña se activa en la Fase 5.');
  };

  return (
    <Screen scroll keyboard>
      <Header title="Cuenta" />

      <SettingsSection title="Datos de la cuenta">
        <SettingsRow icon="mail-outline" label="Correo electrónico" value="Inicia sesión" chevron={false} />
        <SettingsRow icon="calendar-outline" label="Miembro desde" value="—" chevron={false} />
      </SettingsSection>

      <SettingsSection title="Cambiar contraseña">
        <ZText variant="caption" color="textSecondary" style={styles.help}>
          Usa al menos 8 caracteres con letras y números.
        </ZText>
        <ZInput
          icon="lock-closed-outline"
          placeholder="Contraseña actual"
          password
          value={current}
          onChangeText={setCurrent}
          error={errors.current}
        />
        <ZInput
          icon="key-outline"
          placeholder="Nueva contraseña"
          password
          value={next}
          onChangeText={setNext}
          error={errors.next}
        />
        <ZInput
          icon="key-outline"
          placeholder="Repite la nueva contraseña"
          password
          value={confirm}
          onChangeText={setConfirm}
          error={errors.confirm}
        />
        {!!notice && <FormNotice message={notice} />}
        <ZButton title="Actualizar contraseña" onPress={changePassword} style={styles.button} />
      </SettingsSection>
    </Screen>
  );
}

const styles = StyleSheet.create({
  help: { marginBottom: spacing.md },
  button: { marginTop: spacing.sm, marginBottom: spacing.xxl },
});
