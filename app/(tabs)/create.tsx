// Crear publicación: texto, foto o video, con visibilidad.
// Publicar texto, foto o video (etapas 7.1 a 7.3).
import { useState } from 'react';
import { Image } from 'expo-image';
import { useVideoPlayer, VideoView } from 'expo-video';
import * as ImagePicker from 'expo-image-picker';
import { router } from 'expo-router';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Avatar, Checkbox, Chip, FormNotice, Screen, ZButton, ZText } from '@/components';
import { COMFORT_CATEGORIES, canShareInZone, comfortInfo } from '@/constants/comfort';
import { useAuth } from '@/context/AuthContext';
import { postService } from '@/services/postService';
import type { ComfortCategory, PostVisibility } from '@/types';
import { colors, fonts, radius, spacing } from '@/theme';
import { useT } from '@/i18n/useT';
import { scaleText } from '@/theme/textScale';

const MAX_LENGTH = 2200;
const MAX_VIDEO_SECONDS = 30;
const MAX_VIDEO_BYTES = 50 * 1024 * 1024;

type VideoPick = { uri: string; mimeType?: string };

export default function CreateScreen() {
  const t = useT();
  const [text, setText] = useState('');
  const [visibility, setVisibility] = useState<PostVisibility>('public');
  const [notice, setNotice] = useState<string>();
  const [busy, setBusy] = useState(false);
  const [image, setImage] = useState<string>();
  const [video, setVideo] = useState<VideoPick>();
  const [inZone, setInZone] = useState(false);
  const [category, setCategory] = useState<ComfortCategory>();
  const [original, setOriginal] = useState(false);
  const { user, profile } = useAuth();

  const hasMedia = !!image || !!video;
  const zoneReady = !inZone || canShareInZone(category, original, hasMedia);
  const needsMediaHint = inZone && !!comfortInfo(category)?.needsMedia && !hasMedia;
  const canPublish = (text.trim().length > 0 || hasMedia) && zoneReady && !busy;

  const pickImage = async () => {
    setNotice(undefined);
    const res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 1 });
    if (!res.canceled && res.assets[0]) {
      setImage(res.assets[0].uri);
      setVideo(undefined);
    }
  };

  const pickVideo = async () => {
    setNotice(undefined);
    const res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['videos'], quality: 1 });
    if (res.canceled || !res.assets[0]) return;
    const a = res.assets[0];
    if (a.duration && a.duration > MAX_VIDEO_SECONDS * 1000 + 500) {
      return setNotice(t('El video dura más de {n} segundos. Elige uno más corto.', { n: MAX_VIDEO_SECONDS }));
    }
    if (a.fileSize && a.fileSize > MAX_VIDEO_BYTES) {
      return setNotice(t('El video pesa más de 50 MB. Elige uno más corto o de menor calidad.'));
    }
    setVideo({ uri: a.uri, mimeType: a.mimeType });
    setImage(undefined);
  };

  const publish = async () => {
    if (!user) return;
    setBusy(true);
    setNotice(undefined);
    const comfort = inZone ? category : undefined;
    const r = video
      ? await postService.createVideo(user.id, video, text, visibility, comfort)
      : image
        ? await postService.createImage(user.id, image, text, visibility, comfort)
        : await postService.createText(user.id, text.trim(), visibility, comfort);
    setBusy(false);
    if (!r.ok) return setNotice(r.error);
    setText('');
    setImage(undefined);
    setVideo(undefined);
    setInZone(false);
    setCategory(undefined);
    setOriginal(false);
    router.navigate('/home');
  };

  return (
    <Screen keyboard>
      <View style={styles.header}>
        <ZText variant="title">{t('Nueva publicación')}</ZText>
        <ZButton
          title={t('Publicar')}
          small
          disabled={!canPublish}
          loading={busy}
          onPress={publish}
        />
      </View>

      <View style={styles.editor}>
        <Avatar uri={profile?.photo_url} size={40} />
        <TextInput
          style={scaleText(styles.input)}
          placeholder={t('¿Qué estás pensando?')}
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

      {!!image && (
        <View style={styles.preview}>
          <Image source={{ uri: image }} style={StyleSheet.absoluteFill} contentFit="cover" />
          <Pressable style={styles.remove} onPress={() => setImage(undefined)} accessibilityRole="button" accessibilityLabel={t('Quitar foto')}>
            <Ionicons name="close" size={18} color={colors.text} />
          </Pressable>
        </View>
      )}

      {!!video && (
        <View style={styles.preview}>
          <VideoPreview uri={video.uri} />
          <Pressable style={styles.remove} onPress={() => setVideo(undefined)} accessibilityRole="button" accessibilityLabel={t('Quitar video')}>
            <Ionicons name="close" size={18} color={colors.text} />
          </Pressable>
        </View>
      )}

      <View style={styles.mediaRow}>
        <MediaButton icon="image-outline" label={image ? t('Cambiar foto') : t('Foto')} onPress={pickImage} />
        <MediaButton icon="videocam-outline" label={video ? t('Cambiar video') : t('Video')} onPress={pickVideo} />
      </View>

      <ZText variant="caption" color="textSecondary" style={styles.label}>
        {t('¿Quién puede verla?')}
      </ZText>
      <View style={styles.row}>
        <Chip label={t('Todos')} selected={visibility === 'public'} onPress={() => setVisibility('public')} />
        <Chip label={t('Solo seguidores')} selected={visibility === 'followers'} onPress={() => setVisibility('followers')} />
      </View>

      <ZText variant="caption" color="textSecondary" style={styles.zoneLabel}>
        {t('Zona de confort')}
      </ZText>
      <Checkbox checked={inZone} onChange={setInZone}>
        {t('Compartir también en Zona de confort')}
      </Checkbox>
      {inZone && (
        <View style={styles.zoneBox}>
          <ZText variant="caption" color="textSecondary" style={styles.label}>
            {t('Elige una categoría')}
          </ZText>
          <View style={styles.chips}>
            {COMFORT_CATEGORIES.map((c) => (
              <Chip key={c.value} label={t(c.label)} selected={category === c.value} onPress={() => setCategory(c.value)} />
            ))}
          </View>
          {needsMediaHint && (
            <ZText variant="caption" color="danger" style={styles.hint}>
              {t('Para esta categoría agrega una foto o un video.')}
            </ZText>
          )}
          <View style={styles.original}>
            <Checkbox checked={original} onChange={setOriginal}>
              {t('Esta obra es mía o tengo permiso para compartirla')}
            </Checkbox>
          </View>
          <ZText variant="small" color="textMuted" style={styles.hint}>
            {t('En Zona solo se comparten obras propias o con permiso. No se permite contenido sexual explícito. Si ves contenido robado, puedes reportarlo.')}
          </ZText>
        </View>
      )}

      {!!notice && <FormNotice message={notice} />}
    </Screen>
  );
}

function VideoPreview({ uri }: { uri: string }) {
  const player = useVideoPlayer(uri, (p) => {
    p.loop = true;
    p.muted = true;
    p.play();
  });
  return <VideoView player={player} style={StyleSheet.absoluteFill} contentFit="cover" nativeControls={false} />;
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
  preview: {
    marginTop: spacing.lg,
    aspectRatio: 4 / 3,
    borderRadius: radius.lg,
    overflow: 'hidden',
    backgroundColor: colors.surface,
  },
  remove: {
    position: 'absolute',
    top: spacing.sm,
    right: spacing.sm,
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(0,0,0,0.65)',
    borderWidth: 1,
    borderColor: colors.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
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
  zoneLabel: { marginTop: spacing.xl, marginBottom: spacing.sm },
  zoneBox: { marginTop: spacing.md },
  chips: { flexDirection: 'row', flexWrap: 'wrap', rowGap: spacing.sm },
  original: { marginTop: spacing.lg },
  hint: { marginTop: spacing.md },
});
