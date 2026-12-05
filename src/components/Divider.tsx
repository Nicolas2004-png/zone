import { StyleSheet, View } from 'react-native';
import { colors, spacing } from '@/theme';
import { ZText } from './ZText';

/** Separador fino. Con `label` dibuja "──── o ────". */
export function Divider({ label }: { label?: string }) {
  if (!label) return <View style={styles.line} />;
  return (
    <View style={styles.row}>
      <View style={[styles.line, styles.flex]} />
      <ZText variant="caption" color="textSecondary" style={styles.label}>
        {label}
      </ZText>
      <View style={[styles.line, styles.flex]} />
    </View>
  );
}

const styles = StyleSheet.create({
  line: { height: StyleSheet.hairlineWidth, backgroundColor: colors.divider },
  row: { flexDirection: 'row', alignItems: 'center', marginVertical: spacing.lg },
  flex: { flex: 1 },
  label: { marginHorizontal: spacing.md },
});
