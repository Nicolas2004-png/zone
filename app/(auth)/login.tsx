// Inicio de sesión (diseño: login_principal.png).
// Conectado a Supabase Auth. Al iniciar sesión, el layout raíz abre la app automáticamente.
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { AuthCard, FadeIn, FormNotice, Header, PopIn, Screen, ZButton, ZInput, ZoneLogo, ZText } from '@/components';
import { fonts, spacing } from '@/theme';
import { validateEmail, validateLoginPassword } from '@/utils/validation';
import { authService } from '@/services/authService';
import { useT } from '@/i18n/useT';

type Errors = { email?: string; password?: string };

export default function LoginScreen() {
  const t = useT();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<Errors>({});
  const [serverError, setServerError] = useState<string>();
  const [loading, setLoading] = useState(false);

  const onSubmit = async () => {
    const next: Errors = { email: validateEmail(email), password: validateLoginPassword(password) };
    setErrors(next);
    setServerError(undefined);
    if (next.email || next.password || loading) return;

    setLoading(true);
    const res = await authService.signIn(email, password);
    setLoading(false);
    if (res.ok) return; // la sesión cambia y ZONE abre el Inicio sola

    if (res.code === 'email_not_confirmed') {
      await authService.resendSignupCode(email);
      router.push({ pathname: '/verify-email', params: { email: email.trim().toLowerCase() } });
      return;
    }
    setServerError(res.error);
  };

  return (
    <Screen scroll keyboard edges={['top', 'bottom']}>
      <Header />
      <PopIn style={styles.logo}>
        <ZoneLogo size={84} />
      </PopIn>

      <FadeIn delay={200}>
        <ZText variant="display" center>
          {t('Bienvenido')}
        </ZText>
        <ZText color="textSecondary" center style={styles.subtitle}>
          {t('Inicia sesión para continuar')}
        </ZText>
      </FadeIn>

      <FadeIn delay={350}>
      <AuthCard>

      <ZInput
        icon="mail-outline"
        placeholder={t('Correo electrónico')}
        keyboardType="email-address"
        autoCapitalize="none"
        autoComplete="email"
        textContentType="emailAddress"
        returnKeyType="next"
        value={email}
        onChangeText={(v) => {
          setEmail(v);
          if (errors.email) setErrors((e) => ({ ...e, email: undefined }));
        }}
        error={errors.email}
      />
      <ZInput
        icon="lock-closed-outline"
        placeholder={t('Contraseña')}
        password
        autoComplete="current-password"
        textContentType="password"
        returnKeyType="go"
        onSubmitEditing={onSubmit}
        value={password}
        onChangeText={(v) => {
          setPassword(v);
          if (errors.password) setErrors((e) => ({ ...e, password: undefined }));
        }}
        error={errors.password}
      />

      <Pressable onPress={() => router.push('/forgot-password')} style={styles.forgot} hitSlop={8}>
        <ZText variant="caption" color="textSecondary">
          {t('¿Olvidaste tu contraseña?')}
        </ZText>
      </Pressable>

      {!!serverError && <FormNotice tone="error" message={serverError} />}

      <ZButton title={t('Iniciar sesión')} onPress={onSubmit} loading={loading} style={styles.button} />
      </AuthCard>
      </FadeIn>

      <View style={styles.footer}>
        <ZText variant="caption" color="textSecondary">
          {t('¿No tienes una cuenta?')}{' '}
        </ZText>
        <Pressable onPress={() => router.replace('/register')} hitSlop={8}>
          <ZText variant="caption" style={styles.link}>
            {t('Regístrate')}
          </ZText>
        </Pressable>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  logo: { alignItems: 'center', marginTop: spacing.lg, marginBottom: spacing.xxl },
  subtitle: { marginTop: spacing.xs, marginBottom: spacing.xl },
  forgot: { alignSelf: 'flex-end', marginBottom: spacing.md },
  button: { marginTop: spacing.sm },
  footer: { flexDirection: 'row', justifyContent: 'center', marginTop: spacing.xl, marginBottom: spacing.xl },
  link: { fontFamily: fonts.semibold },
});
