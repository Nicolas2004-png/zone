// Barra inferior: Inicio · Zona · Crear · Mensajes · Perfil. Explorar sigue disponible desde la lupa del Inicio y el menú lateral.
import { ColorValue } from 'react-native';
import { Tabs } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useSettings } from '@/context/SettingsContext';
import { colors, fonts } from '@/theme';
import { useT } from '@/i18n/useT';
import { scaleText } from '@/theme/textScale';

type IconName = keyof typeof Ionicons.glyphMap;

const tabIcon =
  (active: IconName, inactive: IconName) =>
  ({ focused, color }: { focused: boolean; color: ColorValue }) => (
    <Ionicons name={focused ? active : inactive} size={24} color={color as string} />
  );

export default function TabsLayout() {
  const { settings } = useSettings();
  const t = useT();
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        animation: settings.reduce_motion ? 'none' : 'shift',
        tabBarActiveTintColor: colors.accent,
        tabBarInactiveTintColor: colors.textSecondary,
        tabBarStyle: {
          backgroundColor: colors.background,
          borderTopColor: colors.divider,
          borderTopWidth: 1,
        },
        tabBarLabelStyle: scaleText({ fontFamily: fonts.medium, fontSize: 11 }),
        sceneStyle: { backgroundColor: colors.background },
      }}
    >
      <Tabs.Screen name="home" options={{ title: t('Inicio'), tabBarIcon: tabIcon('home', 'home-outline') }} />
      <Tabs.Screen name="comfort" options={{ title: t('Zona'), tabBarIcon: tabIcon('sparkles', 'sparkles-outline') }} />
      <Tabs.Screen name="explore" options={{ href: null }} />
      <Tabs.Screen name="create" options={{ title: t('Crear'), tabBarIcon: tabIcon('add-circle', 'add-circle-outline') }} />
      <Tabs.Screen
        name="messages"
        options={{ title: t('Mensajes'), tabBarIcon: tabIcon('chatbubble-ellipses', 'chatbubble-ellipses-outline') }}
      />
      <Tabs.Screen name="profile" options={{ title: t('Perfil'), tabBarIcon: tabIcon('person', 'person-outline') }} />
    </Tabs>
  );
}
