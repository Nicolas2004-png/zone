// Cabecera del perfil (diseño: perfil.png, pantalla izquierda).
import { Pressable, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import type { Profile } from '@/types';
import { useT } from '@/i18n/useT';
import { colors, spacing } from '@/theme';
import { formatCount } from '@/utils/format';
import type { MomentRing } from '@/hooks/useMomentRing';
import { Avatar } from './Avatar';
import { ZButton } from './ZButton';
import { ZText } from './ZText';
import { VerifiedBadge } from './VerifiedBadge';

export type FollowState = 'none' | 'following' | 'requested';

type Props = {
  profile: Profile;
  /** true = es mi perfil (botón "Editar perfil"). */
  isMe: boolean;
  followState?: FollowState;
  onEdit?: () => void;
  onFollow?: () => void;
  onMessage?: () => void;
  onPressFollowers?: () => void;
  onPressFollowing?: () => void;
  /** Momentos Únicos activos de esta persona (aro alrededor de la foto). */
  momentRing?: MomentRing;
  onPressAvatar?: () => void;
};

export function ProfileHeader({
  profile: p,
  isMe,
  followState = 'none',
  onEdit,
  onFollow,
  onMessage,
  onPressFollowers,
  onPressFollowing,
  momentRing,
  onPressAvatar,
}: Props) {
  const t = useT();
  const followLabel = followState === 'following' ? t('Siguiendo') : followState === 'requested' ? t('Solicitado') : t('Seguir');

  return (
    <View style={styles.container}>
      <View style={styles.top}>
        <Pressable
          onPress={momentRing ? onPressAvatar : undefined}
          disabled={!momentRing}
          style={[styles.ring, momentRing && { borderColor: momentRing.unseen > 0 || isMe ? colors.accent : colors.border }]}
          accessibilityRole={momentRing ? 'button' : undefined}
        >
          <Avatar uri={p.photo_url} size={96} bordered={!momentRing} />
        </Pressable>
        <View style={styles.names}>
          <View style={styles.nameRow}>
            <ZText variant="title" numberOfLines={1} style={styles.name}>
              {p.display_name}
            </ZText>
            {p.is_verified && <VerifiedBadge size={18} style={styles.badge} />}
          </View>
          <View style={styles.nameRow}>
            <ZText color="textSecondary" numberOfLines={1}>
              @{p.username}
            </ZText>
            {p.is_private && <Ionicons name="lock-closed" size={12} color={colors.textSecondary} style={styles.badge} />}
          </View>
          {isMe && <ZButton title={t('Editar perfil')} variant="outline" small onPress={onEdit} style={styles.edit} />}
        </View>
      </View>

      {!!p.biography && <ZText style={styles.bio}>{p.biography}</ZText>}

      {!isMe && (
        <View style={styles.buttons}>
          <ZButton
            title={followLabel}
            small
            variant={followState === 'none' ? 'primary' : 'outline'}
            onPress={onFollow}
            style={styles.flex}
          />
          <ZButton title={t('Mensaje')} small variant="outline" onPress={onMessage} style={styles.flex} />
        </View>
      )}

      <View style={styles.stats}>
        <Stat value={p.posts_count} label={t('Publicaciones')} />
        <View style={styles.sep} />
        <Stat value={p.followers_count} label={t('Seguidores')} onPress={onPressFollowers} />
        <View style={styles.sep} />
        <Stat value={p.following_count} label={t('Siguiendo')} onPress={onPressFollowing} />
      </View>
    </View>
  );
}

function Stat({ value, label, onPress }: { value: number; label: string; onPress?: () => void }) {
  return (
    <Pressable style={styles.stat} onPress={onPress} disabled={!onPress} accessibilityRole="button">
      <ZText variant="heading">{formatCount(value)}</ZText>
      <ZText variant="caption" color="textSecondary">
        {label}
      </ZText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  ring: { padding: 4, borderRadius: 60, borderWidth: 2.5, borderColor: 'transparent' },
  container: { paddingHorizontal: spacing.lg, paddingTop: spacing.lg },
  top: { flexDirection: 'row', alignItems: 'center' },
  names: { flex: 1, marginLeft: spacing.lg },
  nameRow: { flexDirection: 'row', alignItems: 'center' },
  name: { flexShrink: 1 },
  badge: { marginLeft: 5 },
  edit: { alignSelf: 'flex-start', marginTop: spacing.md },
  bio: { marginTop: spacing.lg },
  buttons: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.lg },
  flex: { flex: 1 },
  stats: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: spacing.xl,
    paddingBottom: spacing.lg,
  },
  stat: { flex: 1, alignItems: 'center' },
  sep: { width: StyleSheet.hairlineWidth, height: 36, backgroundColor: colors.borderStrong },
});
