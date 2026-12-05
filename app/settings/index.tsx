// Configuración (diseño: perfil.png, pantalla derecha). 12 apartados, cada uno con su pantalla.
import { useState } from 'react';
import { Alert, Platform, Pressable, StyleSheet, View } from 'react-native';
import { router, type Href } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Avatar, FormNotice, Header, Screen, SettingsRow, SettingsSection, ZButton, ZText } from '@/components';
import { colors, spacing } from '@/theme';

type Item = { icon: keyof typeof Ionicons.glyphMap; label: string; href: Href };

const MAIN: Item[] = [
  { icon: 'person-outline', label: 'Editar perfil', href: '/settings/edit-profile' },
  { icon: 'shield-checkmark-outline', label: 'Cuenta', href: '/settings/account' },
  { icon: 'lock-closed-outline', label: 'Privacidad y seguridad', href: '/settings/privacy' },
  { icon: 'notifications-outline', label: 'Notificaciones', href: '/settings/notifications' },
  { icon: 'options-outline', label: 'Preferencias de contenido', href: '/settings/content' },
  { icon: 'globe-outline', label: 'Idioma', href: '/settings/language' },
  { icon: 'moon-outline', label: 'Apariencia', href: '/settings/appearance' },
  { icon: 'ban-outline', label: 'Usuarios bloqueados', href: '/settings/blocked' },
];

const SUPPORT: Item[] = [
  { icon: 'help-circle-outline', label: 'Ayuda y soporte', href: '/settings/help' },
  { icon: 'alert-circle-outline', label: 'Reportar un problema', href: '/settings/report-problem' },
  { icon: 'information-circle-outline', label: 'Acerca de ZONE', href: '/settings/about' },
];

export default function SettingsScreen() {
  const [notice, setNotice] = useState<string>();

  const confirmLogout = () => {
    const doLogout = () => setNotice('El cierre de sesión real se activa en la Fase 5.');
    if (Platform.OS === 'web') return doLogout();
    Alert.alert('Cerrar sesión', '¿Seguro que quieres cerrar sesión?', [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Cerrar sesión', style: 'destructive', onPress: doLogout },
    ]);
  };

  return (
    <Screen scroll>
      <Header title="Configuración" />

      {/* FASE 5: foto, nombre y usuario reales de la sesión */}
      <Pressable style={styles.me} onPress={() => router.push('/settings/edit-profile')} accessibilityRole="button">
        <Avatar size={72} bordered />
        <View style={styles.meText}>
          <ZText variant="heading">Tu perfil</ZText>
          <ZText variant="caption" color="textSecondary">
            Inicia sesión para ver tus datos
          </ZText>
        </View>
        <Ionicons name="chevron-forward" size={22} color={colors.textSecondary} />
      </Pressable>

      <SettingsSection>
        {MAIN.map((i) => (
          <SettingsRow key={i.label} icon={i.icon} label={i.label} onPress={() => router.push(i.href)} />
        ))}
      </SettingsSection>

      <SettingsSection>
        {SUPPORT.map((i) => (
          <SettingsRow key={i.label} icon={i.icon} label={i.label} onPress={() => router.push(i.href)} />
        ))}
      </SettingsSection>

      {!!notice && <FormNotice message={notice} />}

      <ZButton title="Cerrar sesión" variant="outline" onPress={confirmLogout} style={styles.logout} />
      <Pressable onPress={() => router.push('/settings/delete-account')} style={styles.delete} hitSlop={8}>
        <ZText variant="caption" color="danger">
          Eliminar cuenta
        </ZText>
      </Pressable>
    </Screen>
  );
}

const styles = StyleSheet.create({
  me: { flexDirection: 'row', alignItems: 'center', paddingVertical: spacing.lg },
  meText: { flex: 1, marginLeft: spacing.lg },
  logout: { marginTop: spacing.xl },
  delete: { alignSelf: 'center', marginTop: spacing.xl, marginBottom: spacing.xxl },
});
