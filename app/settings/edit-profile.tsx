// Editar perfil: foto, nombre, usuario y biografía (se guardan en Supabase).
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { router } from 'expo-router';
import { Avatar, FormNotice, Header, Screen, ZButton, ZInput, ZText } from '@/components';
import { useAuth } from '@/context/AuthContext';
import { profileService } from '@/services/profileService';
import { colors, fonts, radius, spacing } from '@/theme';
import { normalizeUsername, validateDisplayName, validateUsername } from '@/utils/validation';
import { useT } from '@/i18n/useT';
import { scaleText } from '@/theme/textScale';

const BIO_MAX = 150;

export default function EditProfileScreen() {
  const t = useT();
  const { profile, refreshProfile } = useAuth();
  const [displayName, setDisplayName] = useState('');
  const [username, setUsername] = useState('');
  const [bio, setBio] = useState('');
  const [errors, setErrors] = useState<{ displayName?: string; username?: string }>({});
  const [notice, setNotice] = useState<string>();
  const [saving, setSaving] = useState(false);
  const [photoBusy, setPhotoBusy] = useState(false);
  const [loaded, setLoaded] = useState(false);

  // Rellena los campos con los datos actuales (solo la primera vez)
  useEffect(() => {
    if (profile && !loaded) {
      setDisplayName(profile.display_name);
      setUsername(profile.username);
      setBio(profile.biography);
      setLoaded(true);
    }
  }, [profile, loaded]);

  const changePhoto = async () => {
    if (!profile) return;
    setNotice(undefined);
    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 1,
    });
    if (res.canceled || !res.assets[0]) return;
    setPhotoBusy(true);
    const r = await profileService.changePhoto(profile.id, res.assets[0].uri, profile.photo_url);
    setPhotoBusy(false);
    if (!r.ok) return setNotice(t(r.error));
    await refreshProfile();
  };

  const save = async () => {
    if (!profile) return;
    const next = { displayName: validateDisplayName(displayName), username: validateUsername(username) };
    setErrors(next);
    setNotice(undefined);
    if (next.displayName || next.username) return;

    setSaving(true);
    if (username !== profile.username) {
      const free = await profileService.isUsernameAvailable(username);
      if (free === false) {
        setSaving(false);
        return setErrors((e) => ({ ...e, username: t('Ese nombre de usuario ya está en uso.') }));
      }
    }
    const r = await profileService.update(profile.id, { display_name: displayName, username, biography: bio });
    setSaving(false);
    if (!r.ok) return setNotice(t(r.error));
    await refreshProfile();
    router.back();
  };

  return (
    <Screen scroll keyboard>
      <Header title={t('Editar perfil')} />

      <View style={styles.photo}>
        <Avatar uri={profile?.photo_url} size={104} bordered />
        <Pressable onPress={changePhoto} disabled={photoBusy} hitSlop={8}>
          <ZText variant="bodyStrong" style={styles.change}>
            {photoBusy ? t('Subiendo foto…') : t('Cambiar foto')}
          </ZText>
        </Pressable>
      </View>

      <Label text={t('Nombre')} />
      <ZInput
        placeholder={t('Nombre completo')}
        value={displayName}
        onChangeText={(t) => {
          setDisplayName(t);
          setErrors((e) => ({ ...e, displayName: undefined }));
        }}
        error={errors.displayName ? t(errors.displayName) : undefined}
      />
      <Label text={t('Nombre de usuario')} />
      <ZInput
        icon="at-outline"
        placeholder={t('usuario')}
        autoCapitalize="none"
        maxLength={30}
        value={username}
        onChangeText={(t) => {
          setUsername(normalizeUsername(t));
          setErrors((e) => ({ ...e, username: undefined }));
        }}
        error={errors.username ? t(errors.username) : undefined}
      />
      <Label text={t('Biografía')} />
      <TextInput
        style={scaleText(styles.bio)}
        placeholder={t('Cuéntale al mundo sobre ti')}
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
      <ZButton title={t('Guardar cambios')} onPress={save} loading={saving} style={styles.save} />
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
