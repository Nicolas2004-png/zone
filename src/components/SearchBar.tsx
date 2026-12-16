import { Pressable, StyleSheet, TextInput, TextInputProps, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useT } from '@/i18n/useT';
import { borderWidth, colors, fonts, radius, spacing } from '@/theme';
import { scaleText } from '@/theme/textScale';

type Props = TextInputProps & {
  onClear?: () => void;
};

/** Buscador con lupa y botón para borrar. */
export function SearchBar({ value, onClear, style, ...rest }: Props) {
  const t = useT();
  return (
    <View style={styles.box}>
      <Ionicons name="search" size={18} color={colors.textSecondary} />
      <TextInput
        placeholderTextColor={colors.textSecondary}
        selectionColor={colors.text}
        returnKeyType="search"
        autoCapitalize="none"
        autoCorrect={false}
        value={value}
        style={scaleText([styles.input, style])}
        {...rest}
      />
      {!!value && onClear && (
        <Pressable onPress={onClear} hitSlop={10} accessibilityLabel={t('Borrar búsqueda')}>
          <Ionicons name="close-circle" size={18} color={colors.textSecondary} />
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    height: 44,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    borderWidth: borderWidth.hairline,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    backgroundColor: colors.surface,
  },
  input: { flex: 1, color: colors.text, fontFamily: fonts.regular, fontSize: 15, height: '100%' },
});
