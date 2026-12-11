import { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, radius, spacing } from '@/theme';
import { ZText } from './ZText';

type Props = {
  checked: boolean;
  onChange: (value: boolean) => void;
  children: ReactNode;
  error?: boolean;
};

/** Casilla minimalista con borde fino. */
export function Checkbox({ checked, onChange, children, error }: Props) {
  return (
    <Pressable
      style={styles.row}
      onPress={() => onChange(!checked)}
      accessibilityRole="checkbox"
      accessibilityState={{ checked }}
      hitSlop={6}
    >
      <View
        style={[
          styles.box,
          checked && styles.boxChecked,
          error && !checked && { borderColor: colors.danger },
        ]}
      >
        {checked && <Ionicons name="checkmark" size={14} color={colors.onAccent} />}
      </View>
      <ZText variant="caption" color="textSecondary" style={styles.label}>
        {children}
      </ZText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'flex-start', marginVertical: spacing.sm },
  box: {
    width: 20,
    height: 20,
    borderRadius: radius.sm / 2,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
  },
  boxChecked: { backgroundColor: colors.accent, borderColor: colors.accent },
  label: { flex: 1, marginLeft: spacing.md },
});
