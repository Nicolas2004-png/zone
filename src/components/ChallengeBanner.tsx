// Aviso del reto activo en la Zona: título, días que quedan y botón para participar.
import { Pressable, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { ZText } from './ZText';
import { comfortInfo, tint } from '@/constants/comfort';
import type { Challenge } from '@/types';
import { useT } from '@/i18n/useT';
import { colors, radius, spacing } from '@/theme';
import { daysLeft } from '@/utils/challenge';

export function ChallengeBanner({ challenge }: { challenge: Challenge }) {
  const t = useT();
  const color = comfortInfo(challenge.category)?.color ?? colors.accent;
  const left = daysLeft(challenge.ends_at);
  return (
    <Pressable
      onPress={() => router.push(`/challenge/${challenge.id}`)}
      style={[styles.box, { backgroundColor: tint(color, 0.1), borderColor: tint(color, 0.5) }]}
      accessibilityRole="button"
    >
      <View style={[styles.icon, { backgroundColor: tint(color, 0.2) }]}>
        <Ionicons name="trophy-outline" size={20} color={color} />
      </View>
      <View style={styles.text}>
        <ZText variant="small" style={{ color, letterSpacing: 1 }}>
          {t('RETO DE LA ZONA')} · {left <= 1 ? t('Último día') : t('{n} días', { n: left })}
        </ZText>
        <ZText variant="bodyStrong" numberOfLines={1}>
          {challenge.title}
        </ZText>
        <ZText variant="caption" color="textSecondary">
          {t('{n} obras', { n: challenge.entries })}
          {challenge.joined ? ` · ${t('Ya participaste')}` : ''}
        </ZText>
      </View>
      <Ionicons name="chevron-forward" size={20} color={colors.textSecondary} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  box: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    borderWidth: 1,
    borderRadius: radius.lg,
    padding: spacing.md,
    marginHorizontal: spacing.lg,
    marginBottom: spacing.md,
  },
  icon: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  text: { flex: 1 },
});
