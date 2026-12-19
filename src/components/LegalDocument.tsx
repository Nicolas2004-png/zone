import { StyleSheet, View } from 'react-native';
import { Header } from './Header';
import { Screen } from './Screen';
import { ZText } from './ZText';
import { useT } from '@/i18n/useT';
import { LAST_UPDATE, type LegalSection } from '@/legal/content';
import { spacing } from '@/theme';

/** Pantalla de texto legal (condiciones de uso o política de privacidad). */
export function LegalDocument({ title, sections }: { title: string; sections: LegalSection[] }) {
  const t = useT();
  return (
    <Screen scroll>
      <Header title={t(title)} />
      <ZText variant="caption" color="textMuted" style={styles.date}>
        {t('Última actualización: {date}', { date: t(LAST_UPDATE) })}
      </ZText>
      <ZText variant="caption" color="textSecondary" style={styles.draft}>
        {t('Esta es una versión inicial de este texto. Puede cambiar a medida que ZONE crece; te avisaremos de los cambios importantes.')}
      </ZText>
      {sections.map((s) => (
        <View key={s.title} style={styles.section}>
          <ZText variant="heading" style={styles.title}>
            {t(s.title)}
          </ZText>
          <ZText color="textSecondary">{t(s.body)}</ZText>
        </View>
      ))}
    </Screen>
  );
}

const styles = StyleSheet.create({
  draft: { marginBottom: spacing.md },
  date: { marginBottom: spacing.lg },
  section: { marginBottom: spacing.xl },
  title: { marginBottom: spacing.sm },
});
