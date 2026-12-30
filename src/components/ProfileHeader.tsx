// Cabecera del perfil (diseño: perfil.png, pantalla izquierda).
import { Pressable, StyleSheet, View } from 'react-native';
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import type { Profile } from '@/types';
import { useT } from '@/i18n/useT';
import { colors, spacing, isLight, iconMuted } from '@/theme';
import { formatCount } from '@/utils/format';
import type { MomentRing } from '@/hooks/useMomentRing';
import type { BadgeDef } from '@/constants/badges';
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
  /** Insignias ganadas por retos (se muestran bajo el nombre). */
  badges?: BadgeDef[];
  onPressBadges?: () => void;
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
  badges,
  onPressBadges,
}: Props) {
  const t = useT();
  const followLabel = followState === 'following' ? t('Siguiendo') : followState === 'requested' ? t('Solicitado') : t('Seguir');

  return (
    <View style={styles.container}>
      {/* La foto de perfil, muy difuminada, se refleja de fondo y se funde con el negro. */}
      {!!p.photo_url && (
        <View style={styles.bg} pointerEvents="none">
          <Image source={{ uri: p.photo_url }} style={StyleSheet.absoluteFill} contentFit="cover" blurRadius={45} />
          <View style={[StyleSheet.absoluteFill, styles.dim]} />
          {FADE.map((o, i) => (
            <View key={i} style={[styles.fade, { bottom: i * (BG_H / FADE.length), height: BG_H / FADE.length + 1, opacity: o }]} />
          ))}
        </View>
      )}

      <View style={styles.hero}>
        <Stat value={p.followers_count} label={t('seguidores')} onPress={onPressFollowers} />
        <Pressable
          onPress={momentRing ? onPressAvatar : undefined}
          disabled={!momentRing}
          style={styles.ring}
          accessibilityRole={momentRing ? 'button' : undefined}
        >
          <Avatar uri={p.photo_url} size={128} />
        </Pressable>
        <Stat value={p.posts_count} label={t('publicaciones')} />
      </View>

      <View style={styles.nameRow}>
        <ZText variant="title" numberOfLines={1} style={styles.name}>
          {p.display_name}
        </ZText>
        {p.is_verified && <VerifiedBadge size={20} style={styles.badge} />}
      </View>
      <View style={styles.nameRow}>
        <ZText color="textSecondary" numberOfLines={1}>
          @{p.username}
        </ZText>
        {p.is_private && <Ionicons name="lock-closed" size={12} color={iconMuted} style={styles.badge} />}
      </View>
      {!!p.biography && (
        <ZText color="textSecondary" center style={styles.bio}>
          {p.biography}
        </ZText>
      )}
      {!!badges && badges.length > 0 && (
        <Pressable onPress={onPressBadges} accessibilityRole="button" accessibilityLabel={t('Insignias')} style={styles.badgeRow}>
          {badges.slice(0, 5).map((b) => (
            <View key={b.key} style={styles.badgeDot}>
              <Ionicons name={b.icon} size={14} color={colors.accent} />
            </View>
          ))}
          <ZText variant="caption" color="textSecondary">
            {t('{n} insignias', { n: badges.length })}
          </ZText>
        </Pressable>
      )}
      <Pressable onPress={onPressFollowing} disabled={!onPressFollowing} accessibilityRole="button" style={styles.following}>
        <ZText variant="caption" color="textSecondary">
          <ZText variant="caption">{formatCount(p.following_count)}</ZText> {t('Siguiendo')}
        </ZText>
      </Pressable>

      <View style={styles.buttons}>
        {isMe ? (
          <ZButton title={t('Editar perfil')} variant="outline" onPress={onEdit} style={styles.flex} />
        ) : (
          <>
            <ZButton
              title={followLabel}
              variant={followState === 'none' ? 'primary' : 'outline'}
              onPress={onFollow}
              style={styles.flex}
            />
            <ZButton title={t('Mensaje')} variant={followState === 'none' ? 'outline' : 'primary'} onPress={onMessage} style={styles.flex} />
          </>
        )}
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

const BG_H = 360;
// Opacidades del degradado a negro (de abajo hacia arriba): el fondo se funde con el resto de la pantalla.
const FADE = [1, 0.95, 0.88, 0.78, 0.66, 0.52, 0.38, 0.25, 0.14, 0.06];

const styles = StyleSheet.create({
  container: { paddingHorizontal: spacing.lg, paddingTop: spacing.xl, paddingBottom: spacing.lg, alignItems: 'center' },
  bg: { position: 'absolute', top: -80, left: 0, right: 0, height: BG_H, overflow: 'hidden' },
  dim: { backgroundColor: isLight ? 'rgba(255,255,255,0.55)' : 'rgba(0,0,0,0.45)' },
  fade: { position: 'absolute', left: 0, right: 0, backgroundColor: colors.background },
  hero: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', alignSelf: 'stretch' },
  ring: { padding: 5, borderRadius: 80 },
  nameRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginTop: spacing.xs },
  name: { flexShrink: 1 },
  badge: { marginLeft: 6 },
  badgeRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: spacing.sm },
  badgeDot: { width: 26, height: 26, borderRadius: 13, backgroundColor: colors.accentSoft, alignItems: 'center', justifyContent: 'center' },
  bio: { marginTop: spacing.sm, paddingHorizontal: spacing.lg },
  following: { marginTop: spacing.md },
  buttons: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.lg, alignSelf: 'stretch' },
  flex: { flex: 1 },
  stat: { width: 96, alignItems: 'center' },
});
