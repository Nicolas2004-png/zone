import { StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useT } from '@/i18n/useT';
import { colors, spacing } from '@/theme';
import { ZText } from './ZText';

type Props = {
  title: string;
  icon: keyof typeof Ionicons.glyphMap;
  phase: number;
};

/**
 * TEMPORAL (Fase 3): marca una pantalla cuya estructura ya existe
 * pero cuyo diseño/funcionalidad llega en una fase posterior.
 * No muestra datos falsos. Se elimina cuando todas las pantallas estén construidas.
 */
export function PhasePlaceholder({ title, icon, phase }: Props) {
  const t = useT();
  return (
    <View style={styles.container}>
      <Ionicons name={icon} size={40} color={colors.textSecondary} />
      <ZText variant="title" center style={styles.title}>
        {title}
      </ZText>
      <ZText variant="caption" color="textSecondary" center>
        {t('Se construye en la Fase {phase}', { phase })}
      </ZText>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: spacing.xl },
  title: { marginTop: spacing.lg, marginBottom: spacing.sm },
});
