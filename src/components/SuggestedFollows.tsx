// Tarjeta del inicio para quien sigue a poca gente: personas para seguir, así nadie empieza con el feed vacío.
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Avatar } from './Avatar';
import { ZButton } from './ZButton';
import { ZText } from './ZText';
import { followService } from '@/services/followService';
import { profileService, type PersonResult } from '@/services/profileService';
import { useT } from '@/i18n/useT';
import { colors, iconMuted, radius, spacing } from '@/theme';

const KEY = 'zone_hide_suggested_follows';
const read = () => {
  try {
    return globalThis.localStorage?.getItem(KEY) === '1';
  } catch {
    return false;
  }
};

type Props = { myId: string; followingCount: number };

export function SuggestedFollows({ myId, followingCount }: Props) {
  const t = useT();
  const [hidden, setHidden] = useState(read);
  const [people, setPeople] = useState<PersonResult[]>([]);
  const [state, setState] = useState<Record<string, 'following' | 'requested'>>({});
  const show = !hidden && followingCount < 3;

  useEffect(() => {
    if (!show) return;
    let alive = true;
    void profileService.suggested(myId, 10).then((r) => alive && setPeople(r));
    return () => {
      alive = false;
    };
  }, [show, myId]);

  if (!show || people.length === 0) return null;

  const follow = async (p: PersonResult) => {
    const r = await followService.follow(p.id);
    if (r.ok) setState((s) => ({ ...s, [p.id]: r.state }));
  };
  const hide = () => {
    setHidden(true);
    try {
      globalThis.localStorage?.setItem(KEY, '1');
    } catch {
      // sin almacenamiento: vuelve a salir la próxima vez
    }
  };

  return (
    <View style={styles.box}>
      <View style={styles.head}>
        <View style={styles.headText}>
          <ZText variant="bodyStrong">{t('Personas para seguir')}</ZText>
          <ZText variant="caption" color="textSecondary">
            {t('Sigue a alguien para llenar tu inicio.')}
          </ZText>
        </View>
        <Pressable onPress={hide} hitSlop={10} accessibilityRole="button" accessibilityLabel={t('Cerrar')}>
          <Ionicons name="close" size={20} color={iconMuted} />
        </Pressable>
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row}>
        {people.map((p) => (
          <View key={p.id} style={styles.card}>
            <Pressable onPress={() => router.push(`/user/${p.username}`)} style={styles.who} accessibilityRole="button">
              <Avatar uri={p.photo_url} size={56} />
              <ZText variant="bodyStrong" numberOfLines={1} style={styles.name}>
                {p.display_name || p.username}
              </ZText>
              <ZText variant="caption" color="textSecondary" numberOfLines={1}>
                @{p.username}
              </ZText>
            </Pressable>
            {state[p.id] ? (
              <ZButton title={state[p.id] === 'requested' ? t('Solicitado') : t('Siguiendo')} variant="outline" small disabled />
            ) : (
              <ZButton title={t('Seguir')} small onPress={() => void follow(p)} />
            )}
          </View>
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  box: { marginHorizontal: spacing.lg, marginBottom: spacing.md, padding: spacing.md, borderRadius: radius.lg, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
  head: { flexDirection: 'row', alignItems: 'flex-start', marginBottom: spacing.md },
  headText: { flex: 1 },
  row: { gap: spacing.md },
  card: { width: 132, alignItems: 'center', gap: spacing.sm, padding: spacing.md, borderRadius: radius.lg, backgroundColor: colors.surfaceElevated },
  who: { alignItems: 'center', alignSelf: 'stretch' },
  name: { marginTop: spacing.sm, maxWidth: '100%' },
});
