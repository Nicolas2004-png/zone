// Crear publicación: texto, foto o video, con visibilidad.
// Publicar texto (etapa 7.1). Fotos y videos se añaden en las etapas 7.2 y 7.3.
import { useState } from 'react';
import { router } from 'expo-router';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Avatar, Chip, FormNotice, Screen, ZButton, ZText } from '@/components';
import { useAuth } from '@/context/AuthContext';
import { postService } from '@/services/postService';
import type { PostVisibility } from '@/types';
import { colors, fonts, radius, spacing } from '@/theme';

const MAX_LENGTH = 2200;

export default function CreateScreen() {
  const [text, setText] = useState('');
  const [visibility, setVisibility] = useState<PostVisibility>('public');
  const [notice, setNotice] = useState<string>();
  const [busy, setBusy] = useState(false);
  const { user, profile } = useAuth();

  const canPublish = text.trim().length > 0 && !busy;

  const publish = async () => {
    if (!user) return;
    setBusy(true);
    setNotice(undefined);
    const r = await postService.createText(user.id, text.trim(), visibility);
    setBusy(false);
    if (!r.ok) return setNotice(r.error);
    setText('');
    router.navigate('/home');
  };

  return (
    <Screen keyboard>
      <View style={styles.header}>
        <ZText variant="title">Nueva publicación</ZText>
        <ZButton
          title="Publicar"
          small
          disabled={!canPublish}
          loading={busy}
          onPress={publish}
        />
      </View>

      <View style={styles.editor}>
        <Avatar uri={profile?.photo_url} size={40} />
        <TextInput
          style={styles.input}
          placeholder="¿Qué estás pensando?"
          placeholderTextColor={colors.textSecondary}
          selectionColor={colors.text}
          multiline
          maxLength={MAX_LENGTH}
          value={text}
          onChangeText={setText}
          textAlignVertical="top"
        />
      </View>
      <ZText variant="small" color="textMuted" style={styles.counter}>
        {text.length}/{MAX_LENGTH}
      </ZText>

      <View style={styles.mediaRow}>
        <MediaButton icon="image-outline" label="Foto" onPress={() => setNotice('Adjuntar fotos estará disponible en la siguiente etapa.')} />
        <MediaButton icon="videocam-outline" label="Video" onPress={() => setNotice('Adjuntar videos estará disponible en una etapa próxima.')} />
      </View>

      <ZText variant="caption" color="textSecondary" style={styles.label}>
        ¿Quién puede verla?
      </ZText>
      <View style={styles.row}>
        <Chip label="Todos" selected={visibility === 'public'} onPress={() => setVisibility('public')} />
        <Chip label="Solo seguidores" selected={visibility === 'followers'} onPress={() => setVisibility('followers')} />
      </View>

      {!!notice && <FormNotice message={notice} />}
    </Screen>
  );
}

function MediaButton({ icon, label, onPress }: { icon: keyof typeof Ionicons.glyphMap; label: string; onPress: () => void }) {
  return (
    <Pressable style={styles.mediaBtn} onPress={onPress} accessibilityRole="button">
      <Ionicons name={icon} size={22} color={colors.text} />
      <ZText variant="caption" style={styles.mediaLabel}>
        {label}
      </ZText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: spacing.sm,
    marginBottom: spacing.xl,
  },
  editor: { flexDirection: 'row', alignItems: 'flex-start' },
  input: {
    flex: 1,
    minHeight: 140,
    maxHeight: 260,
    marginLeft: spacing.md,
    color: colors.text,
    fontFamily: fonts.regular,
    fontSize: 17,
    lineHeight: 24,
    paddingTop: spacing.sm,
  },
  counter: { alignSelf: 'flex-end', marginTop: spacing.xs },
  mediaRow: { flexDirection: 'row', gap: spacing.md, marginVertical: spacing.xl },
  mediaBtn: {
    flex: 1,
    height: 56,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
  },
  mediaLabel: { marginLeft: spacing.sm, fontFamily: fonts.medium },
  label: { marginBottom: spacing.sm },
  row: { flexDirection: 'row' },
});
