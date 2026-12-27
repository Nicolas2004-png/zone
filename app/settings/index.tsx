// Configuración (diseño: perfil.png, pantalla derecha). 12 apartados, cada uno con su pantalla.
import { useEffect, useState } from 'react';
import { Platform, Pressable, StyleSheet, View } from 'react-native';
import { router, type Href } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Avatar, FormNotice, Header, Screen, SettingsRow, SettingsSection, ZButton, ZText } from '@/components';
import { colors, spacing } from '@/theme';
import { useAuth } from '@/context/AuthContext';
import { authService } from '@/services/authService';
import { moderationService } from '@/services/moderationService';
import { ZAlert } from '@/components/ZAlert';
import { shareInvite } from '@/utils/shareZone';
import { useT } from '@/i18n/useT';

type Item = { icon: keyof typeof Ionicons.glyphMap; label: string; href: Href };

const MAIN: Item[] = [
  { icon: 'person-outline', label: 'Editar perfil', href: '/settings/edit-profile' },
  { icon: 'shield-checkmark-outline', label: 'Cuenta', href: '/settings/account' },
  { icon: 'ribbon-outline', label: 'Verificación', href: '/settings/verification' },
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
  const t = useT();
  const { profile } = useAuth();
  const [notice, setNotice] = useState<string>();
  const [loggingOut, setLoggingOut] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  useEffect(() => {
    void moderationService.amIAdmin().then(setIsAdmin);
  }, []);

  const confirmLogout = () => {
    const doLogout = async () => {
      setLoggingOut(true);
      const res = await authService.signOut();
      setLoggingOut(false);
      if (!res.ok) setNotice(t(res.error));
      // Al cerrar sesión, ZONE vuelve sola a la pantalla de bienvenida.
    };
    if (Platform.OS === 'web') return doLogout();
    ZAlert.alert(t('Cerrar sesión'), t('¿Seguro que quieres cerrar sesión?'), [
      { text: t('Cancelar'), style: 'cancel' },
      { text: t('Cerrar sesión'), style: 'destructive', onPress: doLogout },
    ]);
  };

  return (
    <Screen scroll>
      <Header title={t('Configuración')} />

      <Pressable style={styles.me} onPress={() => router.push('/settings/edit-profile')} accessibilityRole="button">
        <Avatar uri={profile?.photo_url} size={72} bordered />
        <View style={styles.meText}>
          <ZText variant="heading" numberOfLines={1}>
            {profile?.display_name || t('Tu perfil')}
          </ZText>
          <ZText variant="caption" color="textSecondary" numberOfLines={1}>
            @{profile?.username}
          </ZText>
        </View>
        <Ionicons name="chevron-forward" size={22} color={colors.textSecondary} />
      </Pressable>

      <SettingsSection>
        <SettingsRow icon="person-add-outline" label={t('Invitar amigos')} onPress={() => shareInvite(profile?.username)} />
        {MAIN.map((i) => (
          <SettingsRow key={i.label} icon={i.icon} label={t(i.label)} onPress={() => router.push(i.href)} />
        ))}
        {isAdmin && <SettingsRow icon="construct-outline" label={t('Moderación')} onPress={() => router.push('/settings/moderation')} />}
      </SettingsSection>

      <SettingsSection>
        {SUPPORT.map((i) => (
          <SettingsRow key={i.label} icon={i.icon} label={t(i.label)} onPress={() => router.push(i.href)} />
        ))}
      </SettingsSection>

      {!!notice && <FormNotice tone="error" message={notice} />}

      <ZButton title={t('Cerrar sesión')} variant="outline" onPress={confirmLogout} loading={loggingOut} style={styles.logout} />
      <Pressable onPress={() => router.push('/settings/delete-account')} style={styles.delete} hitSlop={8}>
        <ZText variant="caption" color="danger">
          {t('Eliminar cuenta')}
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
