// Sugerencias de personas mientras escribes una @mención.
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Avatar } from './Avatar';
import { ZText } from './ZText';
import { profileService, type PersonResult } from '@/services/profileService';
import { useAuth } from '@/context/AuthContext';
import { colors, radius, spacing } from '@/theme';
import { activeMention } from '@/utils/mentions';

type Props = { text: string; onPick: (username: string) => void };

export function MentionSuggestions({ text, onPick }: Props) {
  const { profile } = useAuth();
  const query = activeMention(text);
  const [people, setPeople] = useState<PersonResult[]>([]);

  useEffect(() => {
    if (query === null || query.length < 1) {
      setPeople([]);
      return;
    }
    let alive = true;
    const id = setTimeout(async () => {
      const r = await profileService.search(query, profile?.id, 5);
      if (alive) setPeople(r);
    }, 250);
    return () => {
      alive = false;
      clearTimeout(id);
    };
  }, [query, profile?.id]);

  if (query === null || people.length === 0) return null;
  return (
    <View style={styles.box}>
      {people.map((p) => (
        <Pressable key={p.id} style={styles.row} onPress={() => onPick(p.username)} accessibilityRole="button">
          <Avatar uri={p.photo_url} size={32} />
          <View style={styles.names}>
            <ZText variant="bodyStrong" numberOfLines={1}>
              {p.display_name || p.username}
            </ZText>
            <ZText variant="caption" color="textSecondary" numberOfLines={1}>
              @{p.username}
            </ZText>
          </View>
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { backgroundColor: colors.surface, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border, marginVertical: spacing.sm, overflow: 'hidden' },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingHorizontal: spacing.md, paddingVertical: spacing.sm },
  names: { flex: 1 },
});
