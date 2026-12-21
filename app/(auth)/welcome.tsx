// Pantalla de bienvenida (solo se ve sin sesión iniciada): presenta ZONE a quien llega por primera vez.
import { Pressable, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { FormNotice, Screen, ZButton, ZoneLogo, ZText } from '@/components';
import { COMFORT_CATEGORIES, tint } from '@/constants/comfort';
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
        <View style={styles.glow} pointerEvents="none" />
        <ZoneLogo size={84} />
        <ZText variant="title" center style={styles.headline}>
          {t('Tu espacio, a tu manera.')}
        </ZText>
        <ZText color="textSecondary" center style={styles.sub}>
          {t('La red social minimalista para compartir, crear y conectar.')}
        </ZText>
        <View style={styles.dots}>
          {COMFORT_CATEGORIES.map((c) => (
            <View key={c.value} style={[styles.dot, { backgroundColor: c.color }]} />
          ))}
        </View>
      </View>

      <View style={styles.features}>
        {FEATURES.map((f) => (
          <View key={f.title} style={styles.feature}>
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
        ))}
      </View>

      <View style={styles.actions}>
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
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: { alignItems: 'center', paddingTop: spacing.xl },
  glow: {
    position: 'absolute',
    top: 0,
    width: 260,
    height: 260,
    borderRadius: 130,
    backgroundColor: tint(colors.accent, 0.07),
  },
  headline: { marginTop: spacing.xl },
  sub: { marginTop: spacing.sm, paddingHorizontal: spacing.lg },
  dots: { flexDirection: 'row', gap: 8, marginTop: spacing.lg },
  dot: { width: 8, height: 8, borderRadius: 4 },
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
