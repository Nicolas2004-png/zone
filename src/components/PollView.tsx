// Encuesta dentro de una publicación: se vota tocando una opción; después se ven los porcentajes.
import { useCallback, useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { postService } from '@/services/postService';
import type { Poll } from '@/types';
import { colors, radius, spacing } from '@/theme';
import { useT } from '@/i18n/useT';
import { ZText } from './ZText';

function timeLeft(endsAt: string, t: ReturnType<typeof useT>): string {
  const ms = new Date(endsAt).getTime() - Date.now();
  if (ms <= 0) return t('Encuesta terminada');
  const h = Math.ceil(ms / 3600000);
  if (h < 24) return t('Termina en {n} h', { n: h });
  return t('Termina en {n} días', { n: Math.ceil(h / 24) });
}

export function PollView({ postId }: { postId: string }) {
  const t = useT();
  const [poll, setPoll] = useState<Poll | null>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();

  const load = useCallback(() => postService.getPoll(postId).then(setPoll), [postId]);
  useEffect(() => {
    void load();
  }, [load]);

  if (!poll) return null;
  const ended = new Date(poll.endsAt).getTime() <= Date.now();
  const showResults = ended || poll.myOption !== null || poll.total !== null;

  const vote = async (optionId: string) => {
    if (busy || ended || poll.myOption) return;
    setBusy(true);
    setError(undefined);
    const r = await postService.votePoll(postId, optionId);
    if (!r.ok) setError(r.error);
    await load();
    setBusy(false);
  };

  return (
    <View style={styles.box}>
      {poll.options.map((o) => {
        const pct = showResults && poll.total ? Math.round(((o.votes ?? 0) / poll.total) * 100) : 0;
        const mine = poll.myOption === o.id;
        return (
          <Pressable
            key={o.id}
            onPress={() => vote(o.id)}
            disabled={busy || ended || !!poll.myOption}
            style={[styles.option, mine && styles.mine]}
            accessibilityRole="button"
            accessibilityLabel={o.label}
          >
            {showResults && <View style={[styles.fill, { width: `${pct}%` }, mine && styles.fillMine]} />}
            <View style={styles.row}>
              {mine && <Ionicons name="checkmark-circle" size={18} color={colors.accent} style={styles.check} />}
              <ZText numberOfLines={2} style={styles.label}>
                {o.label}
              </ZText>
              {showResults && <ZText variant="bodyStrong">{pct}%</ZText>}
            </View>
          </Pressable>
        );
      })}
      <ZText variant="caption" color="textSecondary" style={styles.meta}>
        {poll.total !== null ? t('{n} votos', { n: poll.total }) + ' · ' : ''}
        {timeLeft(poll.endsAt, t)}
      </ZText>
      {!!error && (
        <ZText variant="caption" color="danger">
          {error}
        </ZText>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { paddingHorizontal: spacing.lg, marginTop: spacing.md, gap: spacing.sm },
  option: {
    minHeight: 48,
    justifyContent: 'center',
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
    paddingHorizontal: spacing.md,
    backgroundColor: colors.surfaceElevated,
  },
  mine: { borderColor: colors.accent },
  fill: { position: 'absolute', left: 0, top: 0, bottom: 0, backgroundColor: colors.accentSoft },
  fillMine: { backgroundColor: colors.accentSoft },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  check: { marginRight: 2 },
  label: { flex: 1 },
  meta: { marginTop: spacing.xs },
});
