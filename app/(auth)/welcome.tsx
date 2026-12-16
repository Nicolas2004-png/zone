// Pantalla de bienvenida (solo se ve sin sesión iniciada).
import { StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { FormNotice, Screen, ZButton, ZoneLogo, ZText } from '@/components';
import { isSupabaseConfigured } from '@/lib/supabase';
import { spacing } from '@/theme';
import { useT } from '@/i18n/useT';

export default function WelcomeScreen() {
  const t = useT();
  return (
    <Screen edges={['top', 'bottom']}>
      <View style={styles.hero}>
        <ZoneLogo size={120} />
        <ZText variant="caption" color="textSecondary" center style={styles.tagline}>
          {t('Conecta  ·  Comparte  ·  Disfruta')}
        </ZText>
      </View>

      <View style={styles.actions}>
        {!isSupabaseConfigured && (
          <FormNotice tone="error" message={t('Falta conectar ZONE con Supabase (URL y clave del proyecto).')} />
        )}
        <ZButton title={t('Iniciar sesión')} onPress={() => router.push('/login')} />
        <ZButton title={t('Crear cuenta')} variant="outline" onPress={() => router.push('/register')} style={styles.gap} />

      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  tagline: { marginTop: spacing.xl },
  actions: { paddingBottom: spacing.xl },
  gap: { marginTop: spacing.md },
});
