// Verificación de correo: se muestra después del registro.
// FASE 5: reenviar el correo y comprobar si el usuario ya verificó.
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { FormNotice, Screen, ZButton, ZText } from '@/components';
import { colors, spacing } from '@/theme';

export default function VerifyEmailScreen() {
  const [notice, setNotice] = useState<string>();

  return (
    <Screen edges={['top', 'bottom']}>
      <View style={styles.center}>
        <View style={styles.iconCircle}>
          <Ionicons name="mail-unread-outline" size={34} color={colors.text} />
        </View>
        <ZText variant="title" center>
          Verifica tu correo
        </ZText>
        <ZText color="textSecondary" center style={styles.text}>
          Te enviamos un enlace de verificación. Ábrelo desde tu correo para activar tu cuenta y vuelve aquí.
        </ZText>
        {!!notice && <FormNotice message={notice} />}
      </View>

      <View style={styles.actions}>
        <ZButton
          title="Ya verifiqué mi correo"
          onPress={() => setNotice('La comprobación de verificación se activa en la Fase 5.')}
        />
        <ZButton
          title="Reenviar correo"
          variant="outline"
          style={styles.gap}
          onPress={() => setNotice('El reenvío de correos se activa en la Fase 5.')}
        />
        <ZButton title="Volver al inicio" variant="ghost" style={styles.gap} onPress={() => router.replace('/welcome')} />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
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
  text: { marginTop: spacing.sm, paddingHorizontal: spacing.sm },
  actions: { paddingBottom: spacing.xl },
  gap: { marginTop: spacing.md },
});
