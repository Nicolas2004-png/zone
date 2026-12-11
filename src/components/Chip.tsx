import { Pressable, StyleSheet } from 'react-native';
import { colors, fonts, radius, spacing } from '@/theme';
import { ZText } from './ZText';

type Props = {
  label: string;
  selected?: boolean;
  onPress?: () => void;
};

/** Etiqueta seleccionable con borde fino (filtros, temas de interés). */
export function Chip({ label, selected, onPress }: Props) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      style={[styles.chip, selected && styles.selected]}
    >
      <ZText
        variant="caption"
        style={[styles.text, { color: selected ? colors.onAccent : colors.text }]}
      >
        {label}
      </ZText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chip: {
    height: 34,
    paddingHorizontal: spacing.lg,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.sm,
  },
  selected: { backgroundColor: colors.accent, borderColor: colors.accent },
  text: { fontFamily: fonts.medium },
});
