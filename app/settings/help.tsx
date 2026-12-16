// Ayuda y soporte: preguntas frecuentes, contacto y reporte de problemas.
import { useState } from 'react';
import { Linking, Pressable, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Header, Screen, SettingsRow, SettingsSection, ZText } from '@/components';
import { SUPPORT_EMAIL } from '@/constants/app';
import { colors, spacing } from '@/theme';
import { useT } from '@/i18n/useT';

const FAQ = [
  {
    q: '¿Cómo hago privada mi cuenta?',
    a: 'Ve a Configuración → Privacidad y activa "Cuenta privada". Solo las personas que apruebes verán tus publicaciones.',
  },
  {
    q: '¿Cómo bloqueo a alguien?',
    a: 'Abre su perfil, toca los tres puntos y elige "Bloquear". Puedes desbloquearlo en Configuración → Usuarios bloqueados.',
  },
  {
    q: '¿Cómo reporto una publicación?',
    a: 'Toca los tres puntos de la publicación y elige "Reportar". Nuestro equipo revisará el contenido.',
  },
  {
    q: 'Olvidé mi contraseña',
    a: 'En la pantalla de inicio de sesión toca "¿Olvidaste tu contraseña?" y te enviaremos un enlace a tu correo.',
  },
  {
    q: '¿Cómo elimino mi cuenta?',
    a: 'Ve a Configuración → Eliminar cuenta. Se borrarán tu perfil, publicaciones y mensajes de forma permanente.',
  },
];

export default function HelpScreen() {
  const t = useT();
  const [open, setOpen] = useState<number | null>(null);

  return (
    <Screen scroll>
      <Header title={t('Ayuda')} />

      <SettingsSection title={t('Preguntas frecuentes')}>
        {FAQ.map((f, i) => (
          <Pressable key={f.q} onPress={() => setOpen(open === i ? null : i)} style={styles.faq}>
            <View style={styles.faqRow}>
              <ZText style={styles.q}>{t(f.q)}</ZText>
              <Ionicons name={open === i ? 'chevron-up' : 'chevron-down'} size={18} color={colors.textSecondary} />
            </View>
            {open === i && (
              <ZText variant="caption" color="textSecondary" style={styles.a}>
                {t(f.a)}
              </ZText>
            )}
          </Pressable>
        ))}
      </SettingsSection>

      <SettingsSection title={t('Contacto')}>
        <SettingsRow
          icon="mail-outline"
          label={t('Escribir a soporte')}
          value={SUPPORT_EMAIL || t('Disponible pronto')}
          chevron={!!SUPPORT_EMAIL}
          onPress={SUPPORT_EMAIL ? () => Linking.openURL(`mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent(t('Soporte ZONE'))}`) : undefined}
        />
        <SettingsRow icon="alert-circle-outline" label={t('Reportar un problema')} onPress={() => router.push('/settings/report-problem')} />
      </SettingsSection>
    </Screen>
  );
}

const styles = StyleSheet.create({
  faq: { paddingVertical: spacing.md },
  faqRow: { flexDirection: 'row', alignItems: 'center' },
  q: { flex: 1, marginRight: spacing.md },
  a: { marginTop: spacing.sm },
});
