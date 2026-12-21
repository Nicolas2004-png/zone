// Pantalla de bienvenida (solo se ve sin sesión iniciada): presenta ZONE a quien llega por primera vez.
import { Pressable, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { FadeIn, FormNotice, Glow, PopIn, RotatingWord, Screen, WaveDots, ZButton, ZoneLogo, ZText } from '@/components';
import { COMFORT_CATEGORIES } from '@/constants/comfort';
import { isSupabaseConfigured } from '@/lib/supabase';
import { colors, radius, spacing } from '@/theme';
import { useT } from '@/i18n/useT';

const FEATURES: { icon: keyof typeof Ionicons.glyphMap; title: string; text: string }[] = [
  { icon: 'images-outline', title: 'Comparte lo que te gusta', text: 'Fotos, videos y textos en un feed limpio y sin ruido.' },
  { icon: 'color-palette-outline', title: 'Zona: tu arte e ideas', text: 'Un rincón con color para dibujos, fotografía, escritura y más.' },
  { icon: 'chatbubbles-outline', title: 'Mensajes y grupos', text: 'Conversa en privado o en grupo, en tiempo real.' },
  { icon: 'shield-checkmark-outline', title: 'Tú tienes el control', text: 'Cuentas privadas, bloqueos y reportes. Sin anuncios.' },
];

export default function WelcomeScreen() {
  const t = useT();
  return (
    <Screen scroll edges={['top', 'bottom']}>
      <View style={styles.hero}>
        <Glow />
        <PopIn>
          <ZoneLogo size={84} />
        </PopIn>
        <FadeIn delay={300}>
          <ZText variant="title" center style={styles.headline}>
            {t('Tu espacio, a tu manera.')}
          </ZText>
        </FadeIn>
        <FadeIn delay={500} style={styles.rotate}>
          <ZText color="textSecondary" center>
            {t('La red social minimalista para')}
          </ZText>
          <RotatingWord words={[t('compartir'), t('crear'), t('conectar')]} />
        </FadeIn>
        <FadeIn delay={700}>
          <WaveDots colorsList={COMFORT_CATEGORIES.map((c) => c.color)} />
        </FadeIn>
      </View>

      <View style={styles.features}>
        {FEATURES.map((f, i) => (
          <FadeIn key={f.title} delay={800 + i * 140}>
            <View style={styles.feature}>
              <View style={styles.iconBox}>
                <Ionicons name={f.icon} size={20} color={colors.accent} />
              </View>
              <View style={styles.featureText}>
                <ZText variant="bodyStrong">{t(f.title)}</ZText>
                <ZText variant="caption" color="textSecondary">
                  {t(f.text)}
                </ZText>
              </View>
            </View>
          </FadeIn>
        ))}
      </View>

      <FadeIn delay={1450} style={styles.actions}>
        {!isSupabaseConfigured && (
          <FormNotice tone="error" message={t('Falta conectar ZONE con Supabase (URL y clave del proyecto).')} />
        )}
        <ZButton title={t('Crear cuenta')} onPress={() => router.push('/register')} />
        <ZButton title={t('Iniciar sesión')} variant="outline" onPress={() => router.push('/login')} style={styles.gap} />

        <ZText variant="small" color="textMuted" center style={styles.legal}>
          {t('Al continuar aceptas las')}{' '}
          <ZText variant="small" color="textSecondary" style={styles.link} onPress={() => router.push('/terms')}>
            {t('Condiciones de uso')}
          </ZText>{' '}
          {t('y la')}{' '}
          <ZText variant="small" color="textSecondary" style={styles.link} onPress={() => router.push('/privacy')}>
            {t('Política de privacidad')}
          </ZText>
          .
        </ZText>
      </FadeIn>
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: { alignItems: 'center', paddingTop: spacing.xl },
  rotate: { alignItems: 'center', marginTop: spacing.sm, gap: 2 },
  headline: { marginTop: spacing.xl },
  features: { marginTop: spacing.xl, gap: spacing.lg },
  feature: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  iconBox: {
    width: 42,
    height: 42,
    borderRadius: radius.md,
    backgroundColor: colors.accentSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  featureText: { flex: 1 },
  actions: { marginTop: spacing.xl, paddingBottom: spacing.lg },
  gap: { marginTop: spacing.md },
  legal: { marginTop: spacing.lg },
  link: { textDecorationLine: 'underline' },
});
