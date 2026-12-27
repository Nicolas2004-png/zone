import { useState } from 'react';
import { Pressable, StyleSheet, TextInput, TextInputProps, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useT } from '@/i18n/useT';
import { colors, fonts, radius, spacing } from '@/theme';
import { ZText } from './ZText';
import { scaleText } from '@/theme/textScale';

type Props = TextInputProps & {
  icon?: keyof typeof Ionicons.glyphMap;
  /** Campo de contraseña con botón de mostrar/ocultar. */
  password?: boolean;
  error?: string;
};

/** Campo de texto con borde fino, icono a la izquierda y mensaje de error opcional. */
export function ZInput({ icon, password, error, style, onFocus, onBlur, ...rest }: Props) {
  const t = useT();
  const [hidden, setHidden] = useState(true);
  const [focused, setFocused] = useState(false);

  return (
    <View style={styles.wrapper}>
      <View
        style={[
          styles.field,
          focused && { borderColor: colors.accent },
          !!error && { borderColor: colors.danger },
        ]}
      >
        {icon && <Ionicons name={icon} size={20} color={colors.textSecondary} style={styles.icon} />}
        <TextInput
          placeholderTextColor={colors.textSecondary}
          selectionColor={colors.accent}
          {...rest}
          secureTextEntry={password && hidden}
          autoCapitalize={password ? 'none' : rest.autoCapitalize}
          autoCorrect={password ? false : rest.autoCorrect}
          onFocus={(e) => {
            setFocused(true);
            onFocus?.(e);
          }}
          onBlur={(e) => {
            setFocused(false);
            onBlur?.(e);
          }}
          style={scaleText([styles.input, style])}
        />
        {password && (
          <Pressable onPress={() => setHidden((h) => !h)} hitSlop={10} accessibilityLabel={t('Mostrar contraseña')}>
            <Ionicons name={hidden ? 'eye-off-outline' : 'eye-outline'} size={20} color={colors.textSecondary} />
          </Pressable>
        )}
      </View>
      {!!error && (
        <ZText variant="caption" color="danger" style={styles.error}>
          {error}
        </ZText>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { marginBottom: spacing.md },
  field: {
    height: 54,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: 'transparent',
    backgroundColor: colors.surfaceElevated,
    borderRadius: radius.lg,
    paddingHorizontal: spacing.lg,
  },
  icon: { marginRight: spacing.md },
  input: { flex: 1, minWidth: 0, color: colors.text, fontFamily: fonts.regular, fontSize: 15, height: '100%' },
  error: { marginTop: spacing.xs, marginLeft: spacing.xs },
});
