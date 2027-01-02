// Registro de usuarios con correo y contraseña.
// Crea la cuenta en Supabase Auth y envía un código de verificación al correo.
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { AuthCard, Checkbox, FormNotice, Header, Screen, ZButton, ZInput, ZText } from '@/components';
import { fonts, spacing } from '@/theme';
import {
  normalizeUsername,
  validateDisplayName,
  validateEmail,
  validatePassword,
  validatePasswordMatch,
  validateUsername,
} from '@/utils/validation';
import { authService } from '@/services/authService';
import { profileService } from '@/services/profileService';
import { useT } from '@/i18n/useT';

type Field = 'displayName' | 'username' | 'email' | 'password' | 'confirm' | 'terms';
type Errors = Partial<Record<Field, string>>;

export default function RegisterScreen() {
  const t = useT();
  const [displayName, setDisplayName] = useState('');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [accepted, setAccepted] = useState(false);
  const [errors, setErrors] = useState<Errors>({});
  const [serverError, setServerError] = useState<string>();
  const [loading, setLoading] = useState(false);

  const clear = (field: Field) => errors[field] && setErrors((e) => ({ ...e, [field]: undefined }));

  const onSubmit = async () => {
    const next: Errors = {
      displayName: validateDisplayName(displayName),
      username: validateUsername(username),
      email: validateEmail(email),
      password: validatePassword(password),
      confirm: validatePasswordMatch(password, confirm),
      terms: accepted ? undefined : t('Debes aceptar para continuar'),
    };
    setErrors(next);
    setServerError(undefined);
    if (Object.values(next).some(Boolean) || loading) return;

    setLoading(true);
    if ((await profileService.isUsernameAvailable(username)) === false) {
      setLoading(false);
      setErrors((e) => ({ ...e, username: t('Ese nombre de usuario ya está en uso') }));
      return;
    }
    const res = await authService.signUp({ email, password, username, displayName });
    setLoading(false);
    if (!res.ok) {
      if (res.code === 'user_already_exists' || res.code === 'email_exists') {
        setErrors((e) => ({ ...e, email: res.error }));
      } else {
        setServerError(res.error);
      }
      return;
    }
    router.replace({ pathname: '/verify-email', params: { email: email.trim().toLowerCase() } });
  };

  return (
    <Screen scroll keyboard edges={['top', 'bottom']}>
      <Header />
      <ZText variant="display" center style={styles.title}>
        {t('Crear cuenta')}
      </ZText>
      <ZText color="textSecondary" center style={styles.subtitle}>
        {t('Únete a ZONE en menos de un minuto')}
      </ZText>

      <AuthCard>
      <ZInput
        icon="person-outline"
        placeholder={t('Nombre completo')}
        autoComplete="name"
        textContentType="name"
        autoCapitalize="words"
        value={displayName}
        onChangeText={(v) => {
          setDisplayName(v);
          clear('displayName');
        }}
        error={errors.displayName}
      />
      <ZInput
        icon="at-outline"
        placeholder={t('Nombre de usuario')}
        autoCapitalize="none"
        autoComplete="username-new"
        textContentType="username"
        maxLength={30}
        value={username}
        onChangeText={(v) => {
          setUsername(normalizeUsername(v));
          clear('username');
        }}
        error={errors.username}
      />
      <ZInput
        icon="mail-outline"
        placeholder={t('Correo electrónico')}
        keyboardType="email-address"
        autoCapitalize="none"
        autoComplete="email"
        textContentType="emailAddress"
        value={email}
        onChangeText={(v) => {
          setEmail(v);
          clear('email');
        }}
        error={errors.email}
      />
      <ZInput
        icon="lock-closed-outline"
        placeholder={t('Contraseña (mín. 8 caracteres)')}
        password
        autoComplete="new-password"
        textContentType="newPassword"
        value={password}
        onChangeText={(v) => {
          setPassword(v);
          clear('password');
        }}
        error={errors.password}
      />
      <ZInput
        icon="lock-closed-outline"
        placeholder={t('Repite la contraseña')}
        password
        autoComplete="new-password"
        textContentType="newPassword"
        value={confirm}
        onChangeText={(v) => {
          setConfirm(v);
          clear('confirm');
        }}
        error={errors.confirm}
      />

      <Checkbox
        checked={accepted}
        onChange={(v) => {
          setAccepted(v);
          clear('terms');
        }}
        error={!!errors.terms}
      >
        {t('Tengo 17 años o más y acepto las')}{' '}
        <ZText variant="caption" color="accent" style={{ textDecorationLine: 'underline' }} onPress={() => router.push('/terms')}>
          {t('Condiciones de uso')}
        </ZText>{' '}
        {t('y la')}{' '}
        <ZText variant="caption" color="accent" style={{ textDecorationLine: 'underline' }} onPress={() => router.push('/privacy')}>
          {t('Política de privacidad')}
        </ZText>
        .
      </Checkbox>

      {!!serverError && <FormNotice tone="error" message={serverError} />}

      <ZButton title={t('Crear cuenta')} onPress={onSubmit} loading={loading} style={styles.button} />
      </AuthCard>

      <View style={styles.footer}>
        <ZText variant="caption" color="textSecondary">
          {t('¿Ya tienes una cuenta?')}{' '}
        </ZText>
        <Pressable onPress={() => router.replace('/login')} hitSlop={8}>
          <ZText variant="caption" style={styles.link}>
            {t('Inicia sesión')}
          </ZText>
        </Pressable>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  title: { marginTop: spacing.lg },
  subtitle: { marginTop: spacing.xs, marginBottom: spacing.xl },
  button: { marginTop: spacing.md },
  footer: { flexDirection: 'row', justifyContent: 'center', marginTop: spacing.xl, marginBottom: spacing.xl },
  link: { fontFamily: fonts.semibold },
});
