// Menú lateral (hamburguesa): accesos secundarios para que la barra inferior no quede apretada.
import { useEffect, useRef, useState } from 'react';
import { Animated, Dimensions, Easing, Modal, Pressable, StyleSheet, View } from 'react-native';
import Constants from 'expo-constants';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '@/context/AuthContext';
import { useSettings } from '@/context/SettingsContext';
import { colors, fonts, radius, spacing } from '@/theme';
import { useT } from '@/i18n/useT';
import { Avatar } from './Avatar';
import { ZText } from './ZText';

type Item = { icon: keyof typeof Ionicons.glyphMap; label: string; href: string };

const ITEMS: Item[] = [
  { icon: 'compass-outline', label: 'Explorar', href: '/explore' },
  { icon: 'notifications-outline', label: 'Notificaciones', href: '/notifications' },
  { icon: 'settings-outline', label: 'Configuración', href: '/settings' },
  { icon: 'help-circle-outline', label: 'Ayuda y soporte', href: '/settings/help' },
  { icon: 'information-circle-outline', label: 'Acerca de ZONE', href: '/settings/about' },
];

/** Tarjeta destacada del asistente: la estrella late suavemente y el borde "respira" (se quieta con "reducir movimiento"). */
function AssistantCard({ onPress, still }: { onPress: () => void; still: boolean }) {
  const t = useT();
  const p = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (still) return;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(p, { toValue: 1, duration: 1400, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
        Animated.timing(p, { toValue: 0, duration: 1400, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [still, p]);
  return (
    <Pressable onPress={onPress} accessibilityRole="button" style={styles.ai}>
      <Animated.View
        pointerEvents="none"
        style={[styles.aiGlow, { opacity: p.interpolate({ inputRange: [0, 1], outputRange: [0.15, 0.7] }) }]}
      />
      <Animated.View style={[styles.aiIcon, { transform: [{ scale: p.interpolate({ inputRange: [0, 1], outputRange: [1, 1.15] }) }] }]}>
        <Ionicons name="sparkles" size={20} color={colors.onAccent} />
      </Animated.View>
      <View style={styles.aiText}>
        <ZText variant="bodyStrong">{t('Asistente ZONE')}</ZText>
        <ZText variant="caption" color="textSecondary">
          {t('Ideas y ayuda para escribir con IA')}
        </ZText>
      </View>
      <Ionicons name="chevron-forward" size={18} color={colors.accent} />
    </Pressable>
  );
}

const WIDTH = Math.min(310, Dimensions.get('window').width * 0.82);

export function SideMenu({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const t = useT();
  const insets = useSafeAreaInsets();
  const { profile } = useAuth();
  const { settings } = useSettings();
  const [mounted, setMounted] = useState(visible);
  const x = useRef(new Animated.Value(-WIDTH)).current;
  const fade = useRef(new Animated.Value(0)).current;
  const ms = settings.reduce_motion ? 0 : 220;

  useEffect(() => {
    if (visible) {
      setMounted(true);
      Animated.parallel([
        Animated.timing(x, { toValue: 0, duration: ms, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
        Animated.timing(fade, { toValue: 1, duration: ms, useNativeDriver: true }),
      ]).start();
    } else if (mounted) {
      Animated.parallel([
        Animated.timing(x, { toValue: -WIDTH, duration: ms, easing: Easing.in(Easing.cubic), useNativeDriver: true }),
        Animated.timing(fade, { toValue: 0, duration: ms, useNativeDriver: true }),
      ]).start(() => setMounted(false));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible]);

  if (!mounted) return null;

  const go = (href: string) => {
    onClose();
    router.push(href as never);
  };

  return (
    <Modal transparent visible animationType="none" onRequestClose={onClose} statusBarTranslucent>
      <View style={StyleSheet.absoluteFill}>
        <Animated.View style={[StyleSheet.absoluteFill, styles.scrim, { opacity: fade }]}>
          <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityLabel={t('Cerrar menú')} accessibilityRole="button" />
        </Animated.View>
        <Animated.View style={[styles.panel, { width: WIDTH, paddingTop: insets.top + spacing.lg, paddingBottom: insets.bottom + spacing.lg, transform: [{ translateX: x }] }]}>
          <Pressable style={styles.me} onPress={() => go('/profile')} accessibilityRole="button">
            <Avatar uri={profile?.photo_url} size={52} />
            <View style={styles.meText}>
              <ZText variant="bodyStrong" numberOfLines={1}>
                {profile?.display_name || profile?.username || ''}
              </ZText>
              {!!profile?.username && (
                <ZText variant="caption" color="textSecondary" numberOfLines={1}>
                  @{profile.username}
                </ZText>
              )}
            </View>
          </Pressable>

          <AssistantCard onPress={() => go('/assistant')} still={settings.reduce_motion} />

          <View style={styles.list}>
            {ITEMS.map((i) => (
              <Pressable key={i.href} style={({ pressed }) => [styles.item, pressed && { backgroundColor: colors.surface }]} onPress={() => go(i.href)} accessibilityRole="button">
                <Ionicons name={i.icon} size={22} color={colors.accent} />
                <ZText style={styles.itemText}>{t(i.label)}</ZText>
              </Pressable>
            ))}
          </View>

          <ZText variant="small" color="textMuted" style={styles.version}>
            ZONE · v{Constants.expoConfig?.version ?? ''}
          </ZText>
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  scrim: { backgroundColor: 'rgba(0,0,0,0.65)' },
  panel: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
    backgroundColor: colors.background,
    borderRightWidth: 1,
    borderRightColor: colors.divider,
    paddingHorizontal: spacing.lg,
  },
  me: { flexDirection: 'row', alignItems: 'center', paddingBottom: spacing.xl, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.divider },
  meText: { marginLeft: spacing.md, flex: 1 },
  ai: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    marginTop: spacing.lg,
    padding: spacing.md,
    borderRadius: radius.lg,
    backgroundColor: colors.accentSoft,
    borderWidth: 1,
    borderColor: colors.accent,
  },
  aiGlow: { position: 'absolute', top: -3, left: -3, right: -3, bottom: -3, borderRadius: radius.lg + 3, borderWidth: 3, borderColor: colors.accent },
  aiIcon: { width: 38, height: 38, borderRadius: 19, backgroundColor: colors.accent, alignItems: 'center', justifyContent: 'center' },
  aiText: { flex: 1 },
  list: { flex: 1, marginTop: spacing.md },
  item: { flexDirection: 'row', alignItems: 'center', paddingVertical: 14, paddingHorizontal: spacing.md, borderRadius: radius.md },
  itemText: { marginLeft: spacing.lg, fontFamily: fonts.medium },
  version: { textAlign: 'center', letterSpacing: 2 },
});
