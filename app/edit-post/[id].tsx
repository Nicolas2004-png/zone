// Editar una publicación propia: texto, ubicación, comentarios y quién la ve (la foto o el video no cambian).
import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Switch, TextInput, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { EmptyState, FormNotice, Screen, ZButton, ZText } from '@/components';
import { useAuth } from '@/context/AuthContext';
import { postService } from '@/services/postService';
import type { Post } from '@/types';
import { postEvents } from '@/utils/postEvents';
import { useT } from '@/i18n/useT';
import { colors, fonts, spacing } from '@/theme';
import { scaleText } from '@/theme/textScale';

const MAX_LENGTH = 2200;

export default function EditPostScreen() {
  const t = useT();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { user } = useAuth();
  const [post, setPost] = useState<Post | null>();
  const [text, setText] = useState('');
  const [location, setLocation] = useState('');
  const [allowComments, setAllowComments] = useState(true);
  const [visibility, setVisibility] = useState<'public' | 'followers'>('public');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string>();

  useEffect(() => {
    if (!id) return;
    void postService.getById(id).then((p) => {
      setPost(p);
      if (p) {
        setText(p.description ?? '');
        setLocation(p.location ?? '');
        setAllowComments(p.allow_comments !== false);
        setVisibility(p.visibility);
      }
    });
  }, [id]);

  if (post === undefined) {
    return (
      <Screen>
        <ActivityIndicator color={colors.text} style={styles.loader} />
      </Screen>
    );
  }
  if (!post || post.user_id !== user?.id) {
    return (
      <Screen>
        <EmptyState icon="alert-circle-outline" title={t('No se puede editar')} message={t('Esta publicación no existe o no es tuya.')} />
      </Screen>
    );
  }

  const needsText = post.media_type === 'text';
  const canSave = !busy && (!needsText || text.trim().length > 0);

  const save = async () => {
    setBusy(true);
    setNotice(undefined);
    const patch = {
      description: text.trim(),
      location: location.trim() || null,
      allow_comments: allowComments,
      visibility,
    };
    const r = await postService.updatePost(post.id, patch);
    setBusy(false);
    if (!r.ok) return setNotice(r.error);
    postEvents.emitUpdated({ ...post, ...patch, edited_at: patch.description !== post.description ? new Date().toISOString() : post.edited_at });
    router.back();
  };

  return (
    <Screen keyboard scroll>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} hitSlop={12} accessibilityRole="button" accessibilityLabel={t('Cerrar')}>
          <Ionicons name="close" size={28} color={colors.text} />
        </Pressable>
        <ZText variant="title">{t('Editar publicación')}</ZText>
        <ZButton title={t('Guardar')} small disabled={!canSave} loading={busy} onPress={save} />
      </View>

      <View style={styles.card}>
        <TextInput
          style={scaleText(styles.input)}
          placeholder={t('¿Qué quieres compartir?')}
          placeholderTextColor={colors.textSecondary}
          selectionColor={colors.accent}
          multiline
          maxLength={MAX_LENGTH}
          value={text}
          onChangeText={setText}
          textAlignVertical="top"
        />
        <ZText variant="small" color="textMuted" style={styles.counter}>
          {text.length}/{MAX_LENGTH}
        </ZText>
      </View>

      <TextInput
        style={scaleText(styles.location)}
        placeholder={t('¿Dónde estás? (ciudad, lugar…)')}
        placeholderTextColor={colors.textSecondary}
        selectionColor={colors.accent}
        maxLength={80}
        value={location}
        onChangeText={setLocation}
      />

      <View style={styles.options}>
        <Pressable style={styles.row} onPress={() => setVisibility((v) => (v === 'public' ? 'followers' : 'public'))} accessibilityRole="button">
          <Ionicons name="lock-closed-outline" size={24} color={colors.text} />
          <ZText style={styles.label}>{t('Quién puede ver esta publicación')}</ZText>
          <ZText color="accent" style={styles.value}>
            {visibility === 'public' ? t('Todos') : t('Solo seguidores')}
          </ZText>
        </Pressable>
        <View style={styles.row}>
          <Ionicons name="chatbubble-outline" size={24} color={colors.text} />
          <ZText style={styles.label}>{t('Permitir comentarios')}</ZText>
          <Switch value={allowComments} onValueChange={setAllowComments} trackColor={{ false: colors.surfaceElevated, true: colors.accent }} thumbColor="#FFFFFF" />
        </View>
      </View>

      <ZText variant="caption" color="textMuted" style={styles.hint}>
        {t('La foto o el video no se pueden cambiar. Si quieres otro, publícalo de nuevo.')}
      </ZText>
      {!!notice && <FormNotice message={notice} />}
    </Screen>
  );
}

const styles = StyleSheet.create({
  loader: { marginTop: spacing.xxl },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingTop: spacing.sm, marginBottom: spacing.xl },
  card: { backgroundColor: colors.surface, borderRadius: 24, borderWidth: 1, borderColor: colors.divider, padding: spacing.lg },
  input: { minHeight: 140, maxHeight: 280, color: colors.text, fontFamily: fonts.regular, fontSize: 18, lineHeight: 25, padding: 0 },
  counter: { alignSelf: 'flex-end', marginTop: spacing.sm },
  location: {
    marginTop: spacing.md,
    backgroundColor: colors.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.divider,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    color: colors.text,
    fontFamily: fonts.regular,
    fontSize: 16,
  },
  options: { marginTop: spacing.xl },
  row: { flexDirection: 'row', alignItems: 'center', minHeight: 56 },
  label: { flex: 1, marginLeft: spacing.lg },
  value: { fontFamily: fonts.medium },
  hint: { marginTop: spacing.md, marginBottom: spacing.xl },
});
