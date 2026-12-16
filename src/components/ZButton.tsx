import { ActivityIndicator, Pressable, StyleSheet, Text, ViewStyle } from 'react-native';
import { scaleText } from '@/theme/textScale';
import { useSettings } from '@/context/SettingsContext';
import { borderWidth, colors, fonts, radius, spacing } from '@/theme';

type Variant = 'primary' | 'outline' | 'ghost' | 'danger';

type Props = {
  title: string;
  onPress?: () => void;
  variant?: Variant;
  loading?: boolean;
  disabled?: boolean;
  small?: boolean;
  style?: ViewStyle;
};

/**
 * Botón de ZONE.
 * - primary: verde eléctrico sólido (acción principal)
 * - outline: borde blanco fino (secundario, como "Editar perfil")
 * - ghost: solo texto
 * - danger: borde rojo (eliminar cuenta)
 */
export function ZButton({ title, onPress, variant = 'primary', loading, disabled, small, style }: Props) {
  useSettings();
  const isDisabled = disabled || loading;
  const textColor = variant === 'primary' ? colors.buttonPrimaryText : variant === 'danger' ? colors.danger : colors.text;

  return (
    <Pressable
      onPress={onPress}
      disabled={isDisabled}
      accessibilityRole="button"
      style={({ pressed }) => [
        styles.base,
        small && styles.small,
        styles[variant],
        (pressed || isDisabled) && { opacity: isDisabled ? 0.45 : 0.75 },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={textColor} />
      ) : (
        <Text style={scaleText([styles.text, small && styles.smallText, { color: textColor }])}>{title}</Text>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    height: 52,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.xl,
  },
  small: { height: 34, borderRadius: radius.pill, paddingHorizontal: spacing.lg },
  primary: { backgroundColor: colors.buttonPrimary },
  outline: { borderWidth: borderWidth.hairline, borderColor: colors.borderStrong },
  ghost: {},
  danger: { borderWidth: borderWidth.hairline, borderColor: colors.danger },
  text: { fontFamily: fonts.semibold, fontSize: 16 },
  smallText: { fontSize: 13 },
});
