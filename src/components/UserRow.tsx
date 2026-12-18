import { memo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import type { Profile } from '@/types';
import { colors, spacing } from '@/theme';
import { Avatar } from './Avatar';
import { ZButton } from './ZButton';
import { ZText } from './ZText';
import { VerifiedBadge } from './VerifiedBadge';

type Props = {
  user: Pick<Profile, 'id' | 'username' | 'display_name' | 'photo_url' | 'is_verified'> & { is_online?: boolean };
  onPress?: () => void;
  /** Botón a la derecha ("Enviar", "Seguir", "Siguiendo"...). */
  actionLabel?: string;
  actionVariant?: 'primary' | 'outline';
  onAction?: () => void;
};

/** Persona en listas: nuevo mensaje, seguidores, seguidos, búsqueda, sugerencias. */
function UserRowBase({ user, onPress, actionLabel, actionVariant = 'outline', onAction }: Props) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.row, pressed && { backgroundColor: colors.surface }]}
      accessibilityRole="button"
    >
      <Avatar uri={user.photo_url} size={52} online={user.is_online} />
      <View style={styles.body}>
        <View style={styles.nameRow}>
          <ZText variant="bodyStrong" numberOfLines={1} style={styles.name}>
            {user.display_name}
          </ZText>
          {user.is_verified && <VerifiedBadge size={14} style={styles.badge} />}
        </View>
        <ZText variant="caption" color="textSecondary" numberOfLines={1}>
          @{user.username}
        </ZText>
      </View>
      {!!actionLabel && <ZButton title={actionLabel} small variant={actionVariant} onPress={onAction} />}
    </Pressable>
  );
}

export const UserRow = memo(UserRowBase);

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: spacing.lg, paddingVertical: spacing.sm },
  body: { flex: 1, marginLeft: spacing.md, marginRight: spacing.sm },
  nameRow: { flexDirection: 'row', alignItems: 'center' },
  name: { flexShrink: 1 },
  badge: { marginLeft: 4 },
});
