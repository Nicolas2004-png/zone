import { Pressable, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, fonts } from '@/theme';
import { ZText } from './ZText';

type Props = {
  name: keyof typeof Ionicons.glyphMap;
  onPress?: () => void;
  size?: number;
  color?: string;
  label: string; // accesibilidad
  /** Número pequeño (notificaciones sin leer). */
  badge?: number;
  disabled?: boolean;
};

/** Icono pulsable con zona táctil amplia y contador opcional. */
export function IconButton({ name, onPress, size = 24, color = colors.text, label, badge, disabled }: Props) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      hitSlop={10}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => [styles.btn, (pressed || disabled) && { opacity: disabled ? 0.35 : 0.6 }]}
    >
      <Ionicons name={name} size={size} color={color} />
      {!!badge && badge > 0 && (
        <View style={styles.badge}>
          <ZText style={styles.badgeText}>{badge > 99 ? '99+' : badge}</ZText>
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  btn: { padding: 4 },
  badge: {
    position: 'absolute',
    top: -2,
    right: -4,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    paddingHorizontal: 4,
    backgroundColor: colors.text,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: { color: colors.background, fontFamily: fonts.semibold, fontSize: 10, lineHeight: 12 },
});
