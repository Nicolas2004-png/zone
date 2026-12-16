// Recuperación de contraseña en 2 pasos:
// 1) El usuario escribe su correo y recibe un código.
// 2) Escribe el código y su nueva contraseña. Al terminar, queda con la sesión iniciada.
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { FormNotice, Header, Screen, ZButton, ZInput, ZText } from '@/components';
import { authService } from '@/services/authService';
import { colors, spacing } from '@/theme';
import { validateEmail, validatePassword, validatePasswordMatch } from '@/utils/validation';
import { useT } from '@/i18n/useT';

type Errors = { email?: string; code?: string; password?: string; confirm?: string };

export default function ForgotPasswordScreen() {
  const t = useT();
  const [step, setStep] = useState<1 | 2>(1);
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [errors, setErrors] = useState<Errors>({});
  const [serverError, setServerError] = useState<string>();
  const [loading, setLoading] = useState(false);

  const sendCode = async () => {
    const err = validateEmail(email);
    setErrors({ email: err });
    setServerError(undefined);
    if (err) return;
    setLoading(true);
    const res = await authService.sendPasswordReset(email);
    setLoading(false);
    if (!res.ok) return setServerError(res.error);
    setStep(2);
  };

  const reset = async () => {
    const e: Errors = {
      code: /^\d{6,8}$/.test(code.trim()) ? undefined : t('Escribe el código que te enviamos'),
      password: validatePassword(password),
      confirm: validatePasswordMatch(password, confirm),
    };
    setErrors(e);
    setServerError(undefined);
    if (Object.values(e).some(Boolean)) return;
    setLoading(true);
    const res = await authService.resetPasswordWithCode(email, code, password);
    setLoading(false);
    if (!res.ok) setServerError(res.error);
    // Si salió bien, la sesión queda iniciada y ZONE abre el Inicio.
  };

  return (
    <Screen scroll keyboard edges={['top', 'bottom']}>
      <Header onBack={step === 2 ? () => setStep(1) : undefined} />
      <View style={styles.iconWrap}>
        <View style={styles.iconCircle}>
          <Ionicons name={step === 1 ? 'key-outline' : 'lock-open-outline'} size={30} color={colors.text} />
        </View>
      </View>
      <ZText variant="title" center>
        {step === 1 ? t('Recuperar contraseña') : t('Nueva contraseña')}
      </ZText>
      <ZText color="textSecondary" center style={styles.subtitle}>
        {step === 1
          ? t('Escribe el correo de tu cuenta y te enviaremos un código para crear una contraseña nueva.')
          : t('Escribe el código que enviamos a {email} y elige tu nueva contraseña.', { email: email.trim().toLowerCase() })}
      </ZText>

      {step === 1 ? (
        <ZInput
          icon="mail-outline"
          placeholder={t('Correo electrónico')}
          keyboardType="email-address"
          autoCapitalize="none"
          autoComplete="email"
          textContentType="emailAddress"
          returnKeyType="send"
          onSubmitEditing={sendCode}
          value={email}
          onChangeText={(v) => {
            setEmail(v);
            setErrors({});
          }}
          error={errors.email}
        />
      ) : (
        <>
          <ZInput
            icon="keypad-outline"
            placeholder={t('Código')}
            keyboardType="number-pad"
            textContentType="oneTimeCode"
            maxLength={8}
            value={code}
            onChangeText={(v) => setCode(v.replace(/\D/g, ''))}
            error={errors.code}
          />
          <ZInput
            icon="lock-closed-outline"
            placeholder={t('Nueva contraseña')}
            password
            textContentType="newPassword"
            value={password}
            onChangeText={setPassword}
            error={errors.password}
          />
          <ZInput
            icon="lock-closed-outline"
            placeholder={t('Repite la nueva contraseña')}
            password
            textContentType="newPassword"
            value={confirm}
            onChangeText={setConfirm}
            error={errors.confirm}
          />
        </>
      )}

      {!!serverError && <FormNotice tone="error" message={serverError} />}

      <ZButton
        title={step === 1 ? t('Enviar código') : t('Guardar contraseña')}
        onPress={step === 1 ? sendCode : reset}
        loading={loading}
        style={styles.button}
      />
      {step === 2 && (
        <ZButton title={t('Reenviar código')} variant="ghost" onPress={sendCode} disabled={loading} style={styles.button} />
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  iconWrap: { alignItems: 'center', marginTop: spacing.xxl, marginBottom: spacing.xl },
  iconCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  subtitle: { marginTop: spacing.sm, marginBottom: spacing.xxl },
  button: { marginTop: spacing.sm },
});
