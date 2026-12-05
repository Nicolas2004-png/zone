// Información de ZONE: versión, condiciones y privacidad.
import { StyleSheet, View } from 'react-native';
import Constants from 'expo-constants';
import { Header, Screen, SettingsRow, SettingsSection, ZoneLogo, ZText } from '@/components';
import { spacing } from '@/theme';

export default function AboutScreen() {
  const version = Constants.expoConfig?.version ?? '1.0.0';
  return (
    <Screen scroll>
      <Header title="Acerca de ZONE" />
      <View style={styles.hero}>
        <ZoneLogo size={96} />
        <ZText variant="caption" color="textSecondary" style={styles.tagline}>
          Conecta · Comparte · Disfruta
        </ZText>
        <ZText variant="caption" color="textMuted">
          Versión {version}
        </ZText>
      </View>
      {/* FASE 13: textos legales definitivos antes de publicar en Play Store. */}
      <SettingsSection>
        <SettingsRow icon="document-text-outline" label="Condiciones de uso" value="Fase 13" chevron={false} />
        <SettingsRow icon="shield-outline" label="Política de privacidad" value="Fase 13" chevron={false} />
        <SettingsRow icon="code-slash-outline" label="Tecnología" value="Expo · Supabase" chevron={false} />
      </SettingsSection>
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: { alignItems: 'center', paddingVertical: spacing.xxl },
  tagline: { marginTop: spacing.lg, marginBottom: spacing.xs },
});
