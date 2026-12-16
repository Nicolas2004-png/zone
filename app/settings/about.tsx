// Información de ZONE: versión, condiciones y privacidad.
import { StyleSheet, View } from 'react-native';
import Constants from 'expo-constants';
import { Header, Screen, SettingsRow, SettingsSection, ZoneLogo, ZText } from '@/components';
import { spacing } from '@/theme';
import { useT } from '@/i18n/useT';

export default function AboutScreen() {
  const t = useT();
  const version = Constants.expoConfig?.version ?? '1.0.0';
  return (
    <Screen scroll>
      <Header title={t('Acerca de ZONE')} />
      <View style={styles.hero}>
        <ZoneLogo size={96} />
        <ZText variant="caption" color="textSecondary" style={styles.tagline}>
          {t('Conecta · Comparte · Disfruta')}
        </ZText>
        <ZText variant="caption" color="textMuted">
          {t('Versión {version}', { version })}
        </ZText>
      </View>
      {/* FASE 13: textos legales definitivos antes de publicar en Play Store. */}
      <SettingsSection>
        <SettingsRow icon="document-text-outline" label={t('Condiciones de uso')} value={t('Fase 13')} chevron={false} />
        <SettingsRow icon="shield-outline" label={t('Política de privacidad')} value={t('Fase 13')} chevron={false} />
        <SettingsRow icon="code-slash-outline" label={t('Tecnología')} value="Expo · Supabase" chevron={false} />
      </SettingsSection>
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: { alignItems: 'center', paddingVertical: spacing.xxl },
  tagline: { marginTop: spacing.lg, marginBottom: spacing.xs },
});
