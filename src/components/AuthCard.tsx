import { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { colors, spacing } from '@/theme';

/** Panel oscuro y redondeado donde van los campos de inicio de sesión y registro. */
export function AuthCard({ children }: { children: ReactNode }) {
  return <View style={styles.card}>{children}</View>;
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: 28,
    borderWidth: 1,
    borderColor: colors.divider,
    padding: spacing.lg,
    paddingTop: spacing.xl,
  },
});
