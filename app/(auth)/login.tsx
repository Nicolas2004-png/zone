// Inicio de sesión (diseño: login_principal.png).
// FASE 4: diseño + validación en el celular. FASE 5: conexión real con Supabase Auth.
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { FormNotice, Header, Screen, ZButton, ZInput, ZoneLogo, ZText } from '@/components';
import { fonts, spacing } from '@/theme';
import { validateEmail, validateLoginPassword } from '@/utils/validation';

type Errors = { email?: string; password?: string };

export default function LoginScreen() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<Errors>({});
  const [notice, setNotice] = useState<string>();

  const onSubmit = () => {
    const next: Errors = { email: validateEmail(email), password: validateLoginPassword(password) };
    setErrors(next);
    if (next.email || next.password) return;
    // FASE 5: aquí se llamará a authService.signIn(email, password).
    setNotice('Formulario válido. La conexión con el servidor se activa en la Fase 5.');
  };

  return (
    <Screen scroll keyboard edges={['top', 'bottom']}>
      <Header />
      <View style={styles.logo}>
        <ZoneLogo size={84} />
      </View>

      <ZText variant="display">Bienvenido</ZText>
      <ZText color="textSecondary" style={styles.subtitle}>
        Inicia sesión para continuar
      </ZText>

      <ZInput
        icon="mail-outline"
        placeholder="Correo electrónico"
        keyboardType="email-address"
        autoCapitalize="none"
        autoComplete="email"
        textContentType="emailAddress"
        returnKeyType="next"
        value={email}
        onChangeText={(t) => {
          setEmail(t);
          if (errors.email) setErrors((e) => ({ ...e, email: undefined }));
        }}
        error={errors.email}
      />
      <ZInput
        icon="lock-closed-outline"
        placeholder="Contraseña"
        password
        autoComplete="current-password"
        textContentType="password"
        returnKeyType="go"
        onSubmitEditing={onSubmit}
        value={password}
        onChangeText={(t) => {
          setPassword(t);
          if (errors.password) setErrors((e) => ({ ...e, password: undefined }));
        }}
        error={errors.password}
      />

      <Pressable onPress={() => router.push('/forgot-password')} style={styles.forgot} hitSlop={8}>
        <ZText variant="caption" color="textSecondary">
          ¿Olvidaste tu contraseña?
        </ZText>
      </Pressable>

      {!!notice && <FormNotice message={notice} />}

      <ZButton title="Iniciar sesión" onPress={onSubmit} style={styles.button} />

      <View style={styles.footer}>
        <ZText variant="caption" color="textSecondary">
          ¿No tienes una cuenta?{' '}
        </ZText>
        <Pressable onPress={() => router.replace('/register')} hitSlop={8}>
          <ZText variant="caption" style={styles.link}>
            Regístrate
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
