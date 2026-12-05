import { StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing } from '@/theme';
import { ZText } from './ZText';
import { ZButton } from './ZButton';

type Props = {
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  message?: string;
  actionLabel?: string;
  onAction?: () => void;
};

/** Estado vacío real (sin datos falsos): icono, título, explicación y acción opcional. */
export function EmptyState({ icon, title, message, actionLabel, onAction }: Props) {
  return (
    <View style={styles.container}>
      <View style={styles.circle}>
        <Ionicons name={icon} size={30} color={colors.text} />
      </View>
      <ZText variant="heading" center>
        {title}
      </ZText>
      {!!message && (
        <ZText variant="caption" color="textSecondary" center style={styles.message}>
          {message}
        </ZText>
      )}
      {!!actionLabel && onAction && (
        <ZButton title={actionLabel} variant="outline" small onPress={onAction} style={styles.action} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { alignItems: 'center', paddingVertical: spacing.xxxl, paddingHorizontal: spacing.xl },
  circle: {
    width: 68,
    height: 68,
    borderRadius: 34,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.lg,
  },
  message: { marginTop: spacing.sm, maxWidth: 280 },
  action: { marginTop: spacing.xl },
});
