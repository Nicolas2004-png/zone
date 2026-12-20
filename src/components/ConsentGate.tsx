// Pantalla obligatoria al entrar: hay que aceptar las Condiciones de uso y el tratamiento de datos.
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Checkbox } from './Checkbox';
import { FormNotice } from './FormNotice';
import { Screen } from './Screen';
import { ZButton } from './ZButton';
import { ZoneLogo } from './ZoneLogo';
import { ZText } from './ZText';
import { LAST_UPDATE, PRIVACY, TERMS, type LegalSection } from '@/legal/content';
import { useT } from '@/i18n/useT';
import { colors, radius, spacing } from '@/theme';

type Doc = 'terms' | 'privacy';

export function ConsentGate({ onAccept }: { onAccept: () => void }) {
  const t = useT();
  const [checked, setChecked] = useState(false);
  const [error, setError] = useState(false);
  const [reading, setReading] = useState<Doc | null>(null);

  if (reading) {
    const sections: LegalSection[] = reading === 'terms' ? TERMS : PRIVACY;
    return (
      <Screen scroll>
        <Pressable style={styles.back} onPress={() => setReading(null)} accessibilityRole="button" hitSlop={10}>
          <Ionicons name="arrow-back" size={22} color={colors.text} />
          <ZText variant="bodyStrong">{reading === 'terms' ? t('Condiciones de uso') : t('Política de privacidad')}</ZText>
        </Pressable>
        <ZText variant="caption" color="textMuted" style={styles.date}>
          {t('Última actualización: {date}', { date: t(LAST_UPDATE) })}
        </ZText>
        {sections.map((s) => (
          <View key={s.title} style={styles.section}>
            <ZText variant="heading" style={styles.sectionTitle}>
              {t(s.title)}
            </ZText>
            <ZText color="textSecondary">{t(s.body)}</ZText>
          </View>
        ))}
        <ZButton title={t('Volver')} variant="outline" onPress={() => setReading(null)} style={styles.sectionTitle} />
      </Screen>
    );
  }

  const submit = () => {
    if (!checked) {
      setError(true);
      return;
    }
    onAccept();
  };

  return (
    <Screen scroll edges={['top', 'bottom']}>
      <View style={styles.hero}>
        <ZoneLogo size={64} />
        <ZText variant="title" center style={styles.title}>
          {t('Antes de entrar')}
        </ZText>
        <ZText color="textSecondary" center style={styles.sub}>
          {t('Para usar ZONE necesitas aceptar nuestras condiciones y el tratamiento de tus datos.')}
        </ZText>
      </View>

      <View style={styles.card}>
        <Ionicons name="shield-checkmark-outline" size={22} color={colors.accent} />
        <ZText variant="caption" color="textSecondary" style={styles.cardText}>
          {t('Tus datos, tu cuenta de correo y tu contraseña están protegidos. La contraseña se guarda cifrada: ni nosotros podemos verla. Nunca vendemos tus datos ni mostramos anuncios.')}
        </ZText>
      </View>

      <Pressable style={styles.link} onPress={() => setReading('terms')} accessibilityRole="button">
        <ZText variant="bodyStrong">{t('Condiciones de uso')}</ZText>
        <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
      </Pressable>
      <Pressable style={styles.link} onPress={() => setReading('privacy')} accessibilityRole="button">
        <ZText variant="bodyStrong">{t('Política de privacidad y tratamiento de datos')}</ZText>
        <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
      </Pressable>

      <Checkbox
        checked={checked}
        onChange={(v) => {
          setChecked(v);
          if (v) setError(false);
        }}
        error={error}
      >
        {t('He leído y acepto las Condiciones de uso y la Política de privacidad y tratamiento de datos de ZONE.')}
      </Checkbox>

      {error && <FormNotice tone="error" message={t('Primero acepta los términos y condiciones, tratamiento de datos para continuar')} />}

      <ZButton title={t('Aceptar y continuar')} onPress={submit} style={styles.button} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: { alignItems: 'center', paddingTop: spacing.xl },
  title: { marginTop: spacing.lg },
  sub: { marginTop: spacing.sm, paddingHorizontal: spacing.md },
  card: {
    flexDirection: 'row',
    gap: spacing.md,
    alignItems: 'flex-start',
    backgroundColor: colors.accentSoft,
    borderRadius: radius.lg,
    padding: spacing.md,
    marginTop: spacing.xl,
    marginBottom: spacing.lg,
  },
  cardText: { flex: 1 },
  link: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    marginBottom: spacing.sm,
  },
  button: { marginTop: spacing.lg, marginBottom: spacing.lg },
  back: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingVertical: spacing.sm },
  date: { marginTop: spacing.sm, marginBottom: spacing.md },
  section: { marginBottom: spacing.lg },
  sectionTitle: { marginTop: spacing.sm, marginBottom: spacing.xs },
});
