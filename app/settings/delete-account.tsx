// Eliminar cuenta: proceso seguro con confirmación escrita y contraseña.
// Borra archivos y cuenta con una función segura del servidor (migración 007).
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { FormNotice, Header, Screen, ZButton, ZInput, ZText } from '@/components';
import { useAuth } from '@/context/AuthContext';
import { accountService } from '@/services/accountService';
import { colors, spacing } from '@/theme';

const CONFIRM_WORD = 'ELIMINAR';

const CONSEQUENCES = [
  'Tu perfil, foto y biografía',
  'Todas tus publicaciones, fotos y videos',
  'Tus comentarios y me gusta',
  'Tus conversaciones y mensajes',
  'Tus seguidores y personas que sigues',
];

export default function DeleteAccountScreen() {
  const [word, setWord] = useState('');
  const [password, setPassword] = useState('');
  const [notice, setNotice] = useState<string>();
  const [busy, setBusy] = useState(false);
  const { user } = useAuth();

  const ready = word.trim().toUpperCase() === CONFIRM_WORD && password.length > 0;

  return (
    <Screen scroll keyboard>
      <Header title="Eliminar cuenta" />

      <View style={styles.warning}>
        <Ionicons name="warning-outline" size={34} color={colors.danger} />
        <ZText variant="title" center style={styles.title}>
          Esta acción no se puede deshacer
        </ZText>
        <ZText color="textSecondary" center>
          Se eliminará de forma permanente:
        </ZText>
      </View>

      {CONSEQUENCES.map((c) => (
        <View key={c} style={styles.item}>
          <Ionicons name="close" size={16} color={colors.danger} />
          <ZText style={styles.itemText}>{c}</ZText>
        </View>
      ))}

      <ZText variant="caption" color="textSecondary" style={styles.label}>
        Escribe {CONFIRM_WORD} para confirmar
      </ZText>
      <ZInput placeholder={CONFIRM_WORD} autoCapitalize="characters" value={word} onChangeText={setWord} />
      <ZInput icon="lock-closed-outline" placeholder="Tu contraseña" password value={password} onChangeText={setPassword} />

      {!!notice && <FormNotice message={notice} />}
      <ZButton
        title="Eliminar mi cuenta definitivamente"
        variant="danger"
        disabled={!ready || busy}
        loading={busy}
        onPress={async () => {
          if (!user?.email) return;
          setNotice(undefined);
          setBusy(true);
          const r = await accountService.deleteAccount(user.email, password);
          setBusy(false);
          if (!r.ok) setNotice(r.error);
          // Si salió bien, la sesión se cierra y la app vuelve sola a la pantalla de bienvenida.
        }}
        style={styles.button}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  warning: { alignItems: 'center', marginVertical: spacing.xl },
  title: { marginVertical: spacing.md },
  item: { flexDirection: 'row', alignItems: 'center', paddingVertical: spacing.xs },
  itemText: { marginLeft: spacing.sm },
  label: { marginTop: spacing.xl, marginBottom: spacing.sm },
  button: { marginTop: spacing.md, marginBottom: spacing.xxl },
});
