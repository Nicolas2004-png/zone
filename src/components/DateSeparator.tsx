import { StyleSheet, View } from 'react-native';
import { colors, spacing } from '@/theme';
import { ZText } from './ZText';

/** "──── Hoy ────" entre mensajes de días distintos. */
export function DateSeparator({ label }: { label: string }) {
  return (
    <View style={styles.row}>
      <View style={styles.line} />
      <ZText variant="caption" color="textSecondary" style={styles.text}>
        {label}
      </ZText>
      <View style={styles.line} />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: spacing.xxxl, marginVertical: spacing.lg },
  line: { flex: 1, height: StyleSheet.hairlineWidth, backgroundColor: colors.divider },
  text: { marginHorizontal: spacing.md },
});
