// Recuperación de contraseña: el usuario recibe un enlace en su correo.
// FASE 5: authService.resetPassword(email).
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { FormNotice, Header, Screen, ZButton, ZInput, ZText } from '@/components';
import { colors, spacing } from '@/theme';
import { validateEmail } from '@/utils/validation';

export default function ForgotPasswordScreen() {
  const [email, setEmail] = useState('');
  const [error, setError] = useState<string>();
  const [notice, setNotice] = useState<string>();

  const onSubmit = () => {
    const err = validateEmail(email);
    setError(err);
    if (err) return;
    setNotice('Formulario válido. El envío del enlace se activa en la Fase 5.');
  };

  return (
    <Screen scroll keyboard edges={['top', 'bottom']}>
      <Header />
      <View style={styles.iconWrap}>
        <View style={styles.iconCircle}>
          <Ionicons name="key-outline" size={30} color={colors.text} />
        </View>
      </View>
      <ZText variant="title" center>
        Recuperar contraseña
      </ZText>
      <ZText color="textSecondary" center style={styles.subtitle}>
        Escribe el correo de tu cuenta y te enviaremos un enlace para crear una contraseña nueva.
      </ZText>

      <ZInput
        icon="mail-outline"
        placeholder="Correo electrónico"
        keyboardType="email-address"
        autoCapitalize="none"
        autoComplete="email"
        textContentType="emailAddress"
        returnKeyType="send"
        onSubmitEditing={onSubmit}
        value={email}
        onChangeText={(t) => {
          setEmail(t);
          setError(undefined);
        }}
        error={error}
      />

      {!!notice && <FormNotice message={notice} />}

      <ZButton title="Enviar enlace" onPress={onSubmit} style={styles.button} />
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
