// Pantalla de bienvenida.
import { StyleSheet, View } from 'react-native';
import { Link, router } from 'expo-router';
import { Screen, ZButton, ZoneLogo, ZText } from '@/components';
import { spacing } from '@/theme';

export default function WelcomeScreen() {
  return (
    <Screen edges={['top', 'bottom']}>
      <View style={styles.hero}>
        <ZoneLogo size={120} />
        <ZText variant="caption" color="textSecondary" center style={styles.tagline}>
          Conecta  ·  Comparte  ·  Disfruta
        </ZText>
      </View>

      <View style={styles.actions}>
        <ZButton title="Iniciar sesión" onPress={() => router.push('/login')} />
        <ZButton title="Crear cuenta" variant="outline" onPress={() => router.push('/register')} style={styles.gap} />

        {/* TEMPORAL (Fase 3): acceso directo para revisar la navegación. Se elimina en la Fase 5. */}
        <Link href="/home" replace style={styles.devLink}>
          <ZText variant="caption" color="textMuted">
            Ver estructura de la app (temporal)
          </ZText>
        </Link>
        <Link href="/verify-email" style={styles.devLinkSmall}>
          <ZText variant="caption" color="textMuted">
            Ver pantalla de verificación (temporal)
          </ZText>
        </Link>
        {__DEV__ && (
          <Link href="/dev/design" style={styles.devLinkSmall}>
            <ZText variant="caption" color="textMuted">
              Galería de diseño (temporal)
            </ZText>
          </Link>
        )}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  tagline: { marginTop: spacing.xl },
  actions: { paddingBottom: spacing.xl },
  gap: { marginTop: spacing.md },
  devLink: { alignSelf: 'center', marginTop: spacing.xl },
  devLinkSmall: { alignSelf: 'center', marginTop: spacing.sm },
});
