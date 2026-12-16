// Verificación de correo con el código de 6 dígitos enviado por Supabase.
// Al verificar, se inicia la sesión y ZONE abre el Inicio automáticamente.
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { FormNotice, Header, Screen, ZButton, ZInput, ZText } from '@/components';
import { authService } from '@/services/authService';
import { colors, fonts, spacing } from '@/theme';
import { useT } from '@/i18n/useT';

const RESEND_SECONDS = 60;

export default function VerifyEmailScreen() {
  const t = useT();
  const { email = '' } = useLocalSearchParams<{ email?: string }>();
  const [code, setCode] = useState('');
  const [error, setError] = useState<string>();
  const [info, setInfo] = useState<string>();
  const [loading, setLoading] = useState(false);
  const [cooldown, setCooldown] = useState(RESEND_SECONDS);

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  const verify = async () => {
    if (!/^\d{6,8}$/.test(code.trim())) return setError(t('Escribe el código de 6 dígitos que te enviamos.'));
    setError(undefined);
    setLoading(true);
    const res = await authService.verifySignupCode(email, code);
    setLoading(false);
    if (!res.ok) setError(res.error);
    // Si es correcto, la sesión se inicia y el layout raíz abre la app.
  };

  const resend = async () => {
    setError(undefined);
    setInfo(undefined);
    const res = await authService.resendSignupCode(email);
    if (!res.ok) return setError(res.error);
    setInfo(t('Te enviamos un código nuevo.'));
    setCooldown(RESEND_SECONDS);
  };

  return (
    <Screen scroll keyboard edges={['top', 'bottom']}>
      <Header onBack={() => router.replace('/welcome')} />
      <View style={styles.center}>
        <View style={styles.iconCircle}>
          <Ionicons name="mail-unread-outline" size={34} color={colors.text} />
        </View>
        <ZText variant="title" center>
          {t('Verifica tu correo')}
        </ZText>
        <ZText color="textSecondary" center style={styles.text}>
          {t('Escribe el código que enviamos a')}{'\n'}
          <ZText style={styles.email}>{email || t('tu correo')}</ZText>
        </ZText>
      </View>

      <ZInput
        icon="keypad-outline"
        placeholder={t('Código')}
        keyboardType="number-pad"
        textContentType="oneTimeCode"
        autoComplete="one-time-code"
        maxLength={8}
        value={code}
        onChangeText={(v) => {
          setCode(v.replace(/\D/g, ''));
          setError(undefined);
        }}
        onSubmitEditing={verify}
        style={code ? styles.codeInput : undefined}
      />

      {!!error && <FormNotice tone="error" message={error} />}
      {!!info && <FormNotice tone="success" message={info} />}

      <ZButton title={t('Verificar')} onPress={verify} loading={loading} style={styles.gap} />
      <ZButton
        title={cooldown > 0 ? t('Reenviar código ({s}s)', { s: cooldown }) : t('Reenviar código')}
        variant="outline"
        disabled={cooldown > 0 || !email}
        onPress={resend}
        style={styles.gap}
      />
      <ZText variant="caption" color="textSecondary" center style={styles.hint}>
        {t('Revisa también la carpeta de spam.')}
      </ZText>
    </Screen>
  );
}

const styles = StyleSheet.create({
  center: { alignItems: 'center', marginTop: spacing.xl, marginBottom: spacing.xxl },
  iconCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.xl,
  },
  text: { marginTop: spacing.sm },
  email: { fontFamily: fonts.semibold },
  codeInput: { fontSize: 20, letterSpacing: 6 },
  gap: { marginTop: spacing.md },
  hint: { marginTop: spacing.lg, marginBottom: spacing.xl },
});
