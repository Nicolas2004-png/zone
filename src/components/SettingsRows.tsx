// Filas de Configuración (diseño: perfil.png, pantalla derecha).
import { ReactNode } from 'react';
import { Pressable, StyleSheet, Switch, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing } from '@/theme';
import { ZText } from './ZText';

type IconName = keyof typeof Ionicons.glyphMap;

/** Fila con icono, texto, valor opcional y flecha ">". */
export function SettingsRow({
  icon,
  label,
  value,
  onPress,
  danger,
  chevron = true,
}: {
  icon?: IconName;
  label: string;
  value?: string;
  onPress?: () => void;
  danger?: boolean;
  chevron?: boolean;
}) {
  const color = danger ? colors.danger : colors.text;
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
      accessibilityRole="button"
    >
      {icon && <Ionicons name={icon} size={24} color={color} style={styles.icon} />}
      <ZText style={[styles.label, { color }]}>{label}</ZText>
      {!!value && (
        <ZText variant="caption" color="textSecondary" style={styles.value} numberOfLines={1}>
          {value}
        </ZText>
      )}
      {chevron && <Ionicons name="chevron-forward" size={20} color={colors.textSecondary} />}
    </Pressable>
  );
}

/** Fila con interruptor (activar/desactivar). */
export function ToggleRow({
  label,
  description,
  value,
  onChange,
  disabled,
}: {
  label: string;
  description?: string;
  value: boolean;
  onChange: (v: boolean) => void;
  disabled?: boolean;
}) {
  return (
    <View style={[styles.row, disabled && styles.disabled]}>
      <View style={styles.texts}>
        <ZText>{label}</ZText>
        {!!description && (
          <ZText variant="caption" color="textSecondary" style={styles.description}>
            {description}
          </ZText>
        )}
      </View>
      <Switch
        value={value}
        onValueChange={onChange}
        disabled={disabled}
        trackColor={{ false: colors.surfaceElevated, true: colors.accent }}
        thumbColor={value ? colors.onAccent : colors.textSecondary}
        ios_backgroundColor={colors.surfaceElevated}
        // Solo web: color del botón cuando está activado.
        {...({ activeThumbColor: colors.background } as object)}
        accessibilityLabel={label}
      />
    </View>
  );
}

/** Grupo de opciones donde solo una puede estar seleccionada. */
export function RadioGroup<T extends string>({
  options,
  value,
  onChange,
}: {
  options: { value: T; label: string; description?: string }[];
  value: T;
  onChange: (v: T) => void;
}) {
  return (
    <View>
      {options.map((o) => {
        const selected = o.value === value;
        return (
          <Pressable
            key={o.value}
            onPress={() => onChange(o.value)}
            style={({ pressed }) => [styles.row, pressed && styles.pressed]}
            accessibilityRole="radio"
            accessibilityState={{ selected }}
          >
            <View style={styles.texts}>
              <ZText>{o.label}</ZText>
              {!!o.description && (
                <ZText variant="caption" color="textSecondary" style={styles.description}>
                  {o.description}
                </ZText>
              )}
            </View>
            <View style={[styles.radio, selected && styles.radioOn]}>
              {selected && <View style={styles.radioDot} />}
            </View>
          </Pressable>
        );
      })}
    </View>
  );
}

/** Título pequeño de sección + separador fino. */
export function SettingsSection({ title, children }: { title?: string; children: ReactNode }) {
  return (
    <View style={styles.section}>
      {!!title && (
        <ZText variant="caption" color="textSecondary" style={styles.sectionTitle}>
          {title.toUpperCase()}
        </ZText>
      )}
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', minHeight: 56, paddingVertical: spacing.sm },
  pressed: { opacity: 0.6 },
  disabled: { opacity: 0.4 },
  icon: { width: 36 },
  label: { flex: 1, fontSize: 16, marginLeft: spacing.sm },
  value: { maxWidth: 150, marginRight: spacing.sm },
  texts: { flex: 1, marginRight: spacing.md },
  description: { marginTop: 2 },
  radio: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 1.5,
    borderColor: colors.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioOn: { borderColor: colors.accent },
  radioDot: { width: 11, height: 11, borderRadius: 5.5, backgroundColor: colors.accent },
  section: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.divider,
    paddingTop: spacing.md,
    marginTop: spacing.md,
  },
  sectionTitle: { letterSpacing: 1, marginBottom: spacing.xs },
});
