// Insignias de una persona: las ganadas y cuánto falta para las demás.
import { useEffect, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Header, Screen, ZText } from '@/components';
import { BADGES, type BadgeStats } from '@/constants/badges';
import { challengeService } from '@/services/challengeService';
import { profileService } from '@/services/profileService';
import { useT } from '@/i18n/useT';
import { colors, radius, spacing } from '@/theme';

export default function BadgesScreen() {
  const t = useT();
  const { username } = useLocalSearchParams<{ username: string }>();
  const [stats, setStats] = useState<BadgeStats>();

  useEffect(() => {
    let alive = true;
    void (async () => {
      const p = await profileService.getByUsername(username ?? '');
      const s = p ? await challengeService.stats(p.id) : { joined: 0, bestLikes: 0 };
      if (alive) setStats(s);
    })();
    return () => {
      alive = false;
    };
  }, [username]);

  return (
    <Screen padded={false}>
      <Header title={t('Insignias')} />
      {!stats ? (
        <ActivityIndicator color={colors.text} style={styles.loader} />
      ) : (
        <ScrollView contentContainerStyle={styles.list}>
          <ZText color="textSecondary" style={styles.intro}>
            {t('Se ganan participando en los retos de la Zona.')}
          </ZText>
          {BADGES.map((b) => {
            const v = Math.min(b.value(stats), b.goal);
            const done = v >= b.goal;
            return (
              <View key={b.key} style={[styles.card, done && styles.cardDone]}>
                <View style={[styles.icon, done && styles.iconDone]}>
                  <Ionicons name={done ? b.icon : 'lock-closed'} size={26} color={done ? colors.onAccent : colors.textMuted} />
                </View>
                <View style={styles.body}>
                  <ZText variant="bodyStrong" color={done ? 'text' : 'textSecondary'}>
                    {t(b.title)}
                  </ZText>
                  <ZText variant="caption" color="textSecondary">
                    {t(b.hint)}
                  </ZText>
                  {!done && (
                    <View style={styles.track}>
                      <View style={[styles.fill, { width: `${(v / b.goal) * 100}%` }]} />
                    </View>
                  )}
                </View>
                {!done && (
                  <ZText variant="caption" color="textMuted">
                    {v}/{b.goal}
                  </ZText>
                )}
              </View>
            );
          })}
        </ScrollView>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  loader: { marginTop: spacing.xxl },
  list: { padding: spacing.lg, gap: spacing.md },
  intro: { marginBottom: spacing.sm },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: radius.lg,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  cardDone: { borderColor: colors.accent },
  icon: { width: 52, height: 52, borderRadius: 26, backgroundColor: colors.surfaceElevated, alignItems: 'center', justifyContent: 'center' },
  iconDone: { backgroundColor: colors.accent },
  body: { flex: 1, gap: 2 },
  track: { height: 5, borderRadius: 3, backgroundColor: colors.surfaceElevated, marginTop: 6, overflow: 'hidden' },
  fill: { height: 5, backgroundColor: colors.accent },
});
