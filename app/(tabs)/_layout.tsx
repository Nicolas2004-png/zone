// Barra inferior flotante: Inicio · Buscar · + (crear) · Notificaciones · Perfil.
// Zona de confort y Mensajes se abren desde los iconos de la cabecera del Inicio (siguen siendo pestañas, sin botón en la barra).
import { ColorValue, GestureResponderEvent, Pressable, StyleSheet } from 'react-native';
import { Tabs } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '@/context/AuthContext';
import { useSettings } from '@/context/SettingsContext';
import { useUnreadCount } from '@/hooks/useNotifications';
import { colors, fonts, iconMuted } from '@/theme';
import { useT } from '@/i18n/useT';
import { scaleText } from '@/theme/textScale';

type IconName = keyof typeof Ionicons.glyphMap;

const tabIcon =
  (active: IconName, inactive: IconName) =>
  ({ focused, color }: { focused: boolean; color: ColorValue }) => (
    <Ionicons name={focused ? active : inactive} size={24} color={color as string} />
  );

/** Botón + central (verde, redondo). */
function CreateButton({ onPress, accessibilityLabel }: { onPress?: ((e: GestureResponderEvent) => void) | null; accessibilityLabel?: string }) {
  return (
    <Pressable onPress={onPress ?? undefined} accessibilityRole="button" accessibilityLabel={accessibilityLabel} style={styles.createWrap}>
      <Ionicons name="add" size={34} color={colors.onAccent} style={styles.create} />
    </Pressable>
  );
}

export default function TabsLayout() {
  const { settings } = useSettings();
  const { user } = useAuth();
  const unread = useUnreadCount(user?.id);
  const t = useT();
  const insets = useSafeAreaInsets();
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        animation: settings.reduce_motion ? 'none' : 'shift',
        tabBarActiveTintColor: colors.accent,
        tabBarInactiveTintColor: iconMuted,
        tabBarStyle: {
          backgroundColor: colors.surface,
          borderTopWidth: 0,
          borderWidth: 1,
          borderColor: colors.divider,
          borderRadius: 30,
          marginHorizontal: 14,
          marginBottom: Math.max(insets.bottom, 10),
          height: 68,
          paddingBottom: 8,
          paddingTop: 8,
        },
        tabBarLabelStyle: scaleText({ fontFamily: fonts.medium, fontSize: 11 }),
        sceneStyle: { backgroundColor: colors.background },
      }}
    >
      <Tabs.Screen name="home" options={{ title: t('Inicio'), tabBarIcon: tabIcon('home', 'home-outline') }} />
      <Tabs.Screen name="explore" options={{ title: t('Buscar'), tabBarIcon: tabIcon('search', 'search-outline') }} />
      <Tabs.Screen name="create" options={{ title: t('Crear'), tabBarLabel: () => null, tabBarButton: CreateButton }} />
      <Tabs.Screen
        name="notifications"
        options={{
          title: t('Notificaciones'),
          tabBarIcon: tabIcon('notifications', 'notifications-outline'),
          tabBarBadge: unread.count > 0 ? (unread.count > 99 ? '99+' : unread.count) : undefined,
          tabBarBadgeStyle: { backgroundColor: colors.accent, color: colors.onAccent, fontSize: 10 },
        }}
      />
      <Tabs.Screen name="profile" options={{ title: t('Perfil'), tabBarIcon: tabIcon('person', 'person-outline') }} />
      <Tabs.Screen name="comfort" options={{ href: null }} />
      <Tabs.Screen name="messages" options={{ href: null }} />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  createWrap: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  create: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: colors.accent,
    textAlign: 'center',
    textAlignVertical: 'center',
    lineHeight: 52,
    overflow: 'hidden',
  },
});
