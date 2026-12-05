// Editar perfil: foto, nombre, usuario, biografía.
// FASE 8: cargar datos actuales, subir foto a Storage y guardar en la tabla profiles.
import { useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';
import { Avatar, FormNotice, Header, Screen, ZButton, ZInput, ZText } from '@/components';
import { colors, fonts, radius, spacing } from '@/theme';
import { normalizeUsername, validateDisplayName, validateUsername } from '@/utils/validation';

const BIO_MAX = 150;

export default function EditProfileScreen() {
  const [displayName, setDisplayName] = useState('');
  const [username, setUsername] = useState('');
  const [bio, setBio] = useState('');
  const [errors, setErrors] = useState<{ displayName?: string; username?: string }>({});
  const [notice, setNotice] = useState<string>();

  const save = () => {
    const next = { displayName: validateDisplayName(displayName), username: validateUsername(username) };
    setErrors(next);
    if (next.displayName || next.username) return;
    setNotice('Guardar el perfil se activa en la Fase 8.');
  };

  return (
    <Screen scroll keyboard>
      <Header title="Editar perfil" />

      <View style={styles.photo}>
        <Avatar size={104} bordered />
        <Pressable onPress={() => setNotice('Cambiar la foto se activa en la Fase 8.')} hitSlop={8}>
          <ZText variant="bodyStrong" style={styles.change}>
            Cambiar foto
          </ZText>
        </Pressable>
      </View>

      <Label text="Nombre" />
      <ZInput
        placeholder="Nombre completo"
        value={displayName}
        onChangeText={(t) => {
          setDisplayName(t);
          setErrors((e) => ({ ...e, displayName: undefined }));
        }}
        error={errors.displayName}
      />
      <Label text="Nombre de usuario" />
      <ZInput
        icon="at-outline"
        placeholder="usuario"
        autoCapitalize="none"
        maxLength={30}
        value={username}
        onChangeText={(t) => {
          setUsername(normalizeUsername(t));
          setErrors((e) => ({ ...e, username: undefined }));
        }}
        error={errors.username}
      />
      <Label text="Biografía" />
      <TextInput
        style={styles.bio}
        placeholder="Cuéntale al mundo sobre ti"
        placeholderTextColor={colors.textSecondary}
        selectionColor={colors.text}
        multiline
        maxLength={BIO_MAX}
        value={bio}
        onChangeText={setBio}
        textAlignVertical="top"
      />
      <ZText variant="small" color="textMuted" style={styles.counter}>
        {bio.length}/{BIO_MAX}
      </ZText>

      {!!notice && <FormNotice message={notice} />}
      <ZButton title="Guardar cambios" onPress={save} style={styles.save} />
    </Screen>
  );
}

function Label({ text }: { text: string }) {
  return (
    <ZText variant="caption" color="textSecondary" style={styles.label}>
      {text}
    </ZText>
  );
}

const styles = StyleSheet.create({
  photo: { alignItems: 'center', marginVertical: spacing.xl },
  change: { marginTop: spacing.md },
  label: { marginBottom: spacing.xs, marginLeft: spacing.xs },
  bio: {
    minHeight: 100,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    padding: spacing.lg,
    color: colors.text,
    fontFamily: fonts.regular,
    fontSize: 15,
  },
  counter: { alignSelf: 'flex-end', marginTop: spacing.xs },
  save: { marginTop: spacing.lg, marginBottom: spacing.xxl },
});
