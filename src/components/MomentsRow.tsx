// Fila de Momentos Únicos en Inicio: tarjetas verticales pequeñas con borde verde si hay algo sin ver.
import { useEffect, useRef } from 'react';
import { Animated, Easing, FlatList, Pressable, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Avatar } from './Avatar';
import { ZText } from './ZText';
import type { MomentAuthor } from '@/services/momentService';
import { useT } from '@/i18n/useT';
import { useSettings } from '@/context/SettingsContext';
import { colors, radius, spacing } from '@/theme';

type Props = {
  mine?: MomentAuthor;
  others: MomentAuthor[];
  myPhoto?: string | null;
  myId?: string;
};

const W = 68;
const H = 96;


/** Aro verde que "respira" alrededor de las tarjetas con Momentos sin ver (se quieta con "reducir movimiento"). */
function PulseRing({ active }: { active: boolean }) {
  const { settings } = useSettings();
  const p = useRef(new Animated.Value(0)).current;
  const animate = active && !settings.reduce_motion;

  useEffect(() => {
    if (!animate) {
      p.setValue(0);
      return;
    }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(p, { toValue: 1, duration: 1300, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
        Animated.timing(p, { toValue: 0, duration: 1300, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [animate, p]);

  if (!active) return null;
  return (
    <>
      <Animated.View
        pointerEvents="none"
        style={[
          styles.glow,
          { opacity: p.interpolate({ inputRange: [0, 1], outputRange: [0.12, 0.5] }), transform: [{ scale: p.interpolate({ inputRange: [0, 1], outputRange: [1, 1.1] }) }] },
        ]}
      />
      <Animated.View
        pointerEvents="none"
        style={[styles.ring, { opacity: p.interpolate({ inputRange: [0, 1], outputRange: [0.55, 1] }) }]}
      />
    </>
  );
}

export function MomentsRow({ mine, others, myPhoto, myId }: Props) {
  const t = useT();
  return (
    <View style={styles.wrap}>
      <ZText variant="small" color="textMuted" style={styles.label}>
        {t('MOMENTOS ÚNICOS')}
      </ZText>
      <FlatList
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.list}
        data={[{ key: 'me' as const }, ...others.map((o) => ({ key: o.author_id, author: o }))]}
        keyExtractor={(x) => x.key}
        renderItem={({ item }) => {
          if (!('author' in item)) {
            const has = !!mine;
            return (
              <View style={styles.cardBox}>
                <Pressable
                  style={[styles.card, has && styles.cardMine]}
                  onPress={() => (has && myId ? router.push(`/moments/${myId}`) : router.push('/moments/new'))}
                  accessibilityRole="button"
                  accessibilityLabel={t('Tu Momento Único')}
                >
                  <PulseRing active={has} />
                  <Avatar uri={myPhoto} size={36} />
                  <Pressable
                    style={styles.plus}
                    onPress={() => router.push('/moments/new')}
                    hitSlop={8}
                    accessibilityRole="button"
                    accessibilityLabel={t('Crear Momento Único')}
                  >
                    <Ionicons name="add" size={16} color={colors.onAccent} />
                  </Pressable>
                </Pressable>
                <ZText variant="small" color="textSecondary" numberOfLines={1} style={styles.name}>
                  {t('Tu Momento')}
                </ZText>
              </View>
            );
          }
          const a = item.author;
          const unseen = a.unseen_count > 0;
          return (
            <View style={styles.cardBox}>
              <Pressable
                style={[styles.card, unseen ? styles.cardUnseen : styles.cardSeen, a.discover && !unseen && styles.cardSeen]}
                onPress={() => router.push(`/moments/${a.author_id}`)}
                accessibilityRole="button"
                accessibilityLabel={a.display_name || a.username}
              >
                <PulseRing active={unseen} />
                <Avatar uri={a.photo_url} size={36} />
                {a.moment_count > 1 && (
                  <View style={styles.count}>
                    <ZText variant="small" color="onAccent">
                      {a.moment_count}
                    </ZText>
                  </View>
                )}
              </Pressable>
              <ZText variant="small" color={unseen ? 'text' : 'textMuted'} numberOfLines={1} style={styles.name}>
                {a.display_name || a.username}
              </ZText>
            </View>
          );
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { paddingTop: spacing.sm },
  label: { marginHorizontal: spacing.lg, marginBottom: spacing.sm, letterSpacing: 1 },
  list: { paddingHorizontal: spacing.lg, gap: spacing.md },
  cardBox: { width: W, alignItems: 'center' },
  card: {
    width: W,
    height: H,
    borderRadius: radius.lg,
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardMine: { borderColor: colors.accent },
  cardUnseen: { borderColor: colors.accent, backgroundColor: colors.accentSoft },
  cardSeen: { borderColor: colors.border },
  glow: { position: 'absolute', top: -4, left: -4, right: -4, bottom: -4, borderRadius: radius.lg + 4, borderWidth: 5, borderColor: colors.accent },
  ring: { position: 'absolute', top: -2, left: -2, right: -2, bottom: -2, borderRadius: radius.lg + 2, borderWidth: 2.5, borderColor: colors.accent },
  plus: {
    position: 'absolute',
    bottom: 8,
    right: 8,
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  count: {
    position: 'absolute',
    bottom: 6,
    minWidth: 20,
    paddingHorizontal: 5,
    height: 18,
    borderRadius: 9,
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  name: { marginTop: 6, maxWidth: W },
});
