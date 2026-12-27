// Ilustraciones de la presentación inicial (hechas con formas e iconos, sin imágenes).
import { StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, radius } from '@/theme';
import { PopIn } from './Motion';

type Icon = keyof typeof Ionicons.glyphMap;

const ART: { icons: [Icon, Icon, Icon]; rows: number }[] = [
  { icons: ['heart', 'chatbubble', 'images'], rows: 3 },
  { icons: ['time', 'sparkles', 'color-palette'], rows: 2 },
  { icons: ['shield-checkmark', 'lock-closed', 'ban'], rows: 2 },
];

/** Teléfono con contenido de ejemplo y tres insignias verdes flotando alrededor. */
export function OnboardingArt({ index }: { index: number }) {
  const a = ART[index % ART.length];
  return (
    <View style={styles.wrap}>
      <View style={styles.glow} />
      <View style={styles.phone}>
        <View style={styles.island} />
        <View style={styles.avatars}>
          {[0, 1, 2].map((i) => (
            <View key={i} style={styles.avatar} />
          ))}
        </View>
        {Array.from({ length: a.rows }).map((_, i) => (
          <View key={i} style={styles.card}>
            <View style={[styles.line, { width: '60%' }]} />
            <View style={[styles.line, { width: '35%', opacity: 0.5 }]} />
            <View style={styles.pic} />
          </View>
        ))}
      </View>
      <PopIn delay={150} style={[styles.badge, { top: 26, left: 18 }]}>
        <Ionicons name={a.icons[0]} size={26} color={colors.onAccent} />
      </PopIn>
      <PopIn delay={300} style={[styles.badge, styles.badgeBig, { top: 120, right: 6 }]}>
        <Ionicons name={a.icons[1]} size={32} color={colors.onAccent} />
      </PopIn>
      <PopIn delay={450} style={[styles.badge, { bottom: 40, left: 30 }]}>
        <Ionicons name={a.icons[2]} size={24} color={colors.onAccent} />
      </PopIn>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { width: 280, height: 330, alignItems: 'center', justifyContent: 'center' },
  glow: { position: 'absolute', width: 260, height: 260, borderRadius: 130, backgroundColor: colors.accent, opacity: 0.1 },
  phone: {
    width: 170,
    height: 300,
    borderRadius: 34,
    borderWidth: 6,
    borderColor: '#2a2a2a',
    backgroundColor: '#0b0b0b',
    paddingTop: 24,
    paddingHorizontal: 10,
    overflow: 'hidden',
  },
  island: { position: 'absolute', top: 7, alignSelf: 'center', width: 44, height: 12, borderRadius: 8, backgroundColor: '#000' },
  avatars: { flexDirection: 'row', gap: 8, marginBottom: 10, marginTop: 4 },
  avatar: { width: 30, height: 30, borderRadius: 15, borderWidth: 2, borderColor: colors.accent, backgroundColor: '#1d1d1d' },
  card: { backgroundColor: '#141414', borderRadius: radius.md, padding: 8, marginBottom: 8, gap: 5 },
  line: { height: 6, borderRadius: 3, backgroundColor: '#444' },
  pic: { height: 52, borderRadius: 8, backgroundColor: '#1d2a22' },
  badge: { position: 'absolute', width: 52, height: 52, borderRadius: 26, backgroundColor: colors.accent, alignItems: 'center', justifyContent: 'center' },
  badgeBig: { width: 64, height: 64, borderRadius: 32 },
});
