// Pantalla de bienvenida (solo se ve sin sesión iniciada).
import { StyleSheet, View } from 'react-native';
import { Link, router } from 'expo-router';
import { FormNotice, Screen, ZButton, ZoneLogo, ZText } from '@/components';
import { isSupabaseConfigured } from '@/lib/supabase';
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
        {!isSupabaseConfigured && (
          <FormNotice tone="error" message="Falta conectar ZONE con Supabase (URL y clave del proyecto)." />
        )}
        <ZButton title="Iniciar sesión" onPress={() => router.push('/login')} />
        <ZButton title="Crear cuenta" variant="outline" onPress={() => router.push('/register')} style={styles.gap} />

        {__DEV__ && (
          <Link href="/dev/design" style={styles.devLink}>
            <ZText variant="caption" color="textMuted">
              Galería de diseño (solo desarrollo)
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
});
