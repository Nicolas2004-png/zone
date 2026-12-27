// Compartir una obra en la Zona de confort. También aparece en el feed normal.
import { useState } from 'react';
import { Image } from 'expo-image';
import { useVideoPlayer, VideoView } from 'expo-video';
import { router, useLocalSearchParams } from 'expo-router';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Checkbox, Chip, FormNotice, Header, Screen, ZButton, ZText } from '@/components';
import { COMFORT_CATEGORIES, canShareInZone, comfortInfo, tint } from '@/constants/comfort';
import { useAuth } from '@/context/AuthContext';
import { useMediaPick } from '@/hooks/useMediaPick';
import { postService } from '@/services/postService';
import type { ComfortCategory, PostVisibility } from '@/types';
import { colors, fonts, radius, spacing, onMedia } from '@/theme';
import { scaleText } from '@/theme/textScale';
import { useT } from '@/i18n/useT';

const MAX_LENGTH = 2200;

export default function NewWorkScreen() {
  const t = useT();
  const { user } = useAuth();
  const media = useMediaPick();
  const params = useLocalSearchParams<{ challenge?: string; category?: string }>();
  const challengeId = typeof params.challenge === 'string' ? params.challenge : undefined;
  const [category, setCategory] = useState<ComfortCategory | undefined>(() =>
    COMFORT_CATEGORIES.some((c) => c.value === params.category) ? (params.category as ComfortCategory) : undefined,
  );
  const [text, setText] = useState('');
  const [visibility, setVisibility] = useState<PostVisibility>('public');
  const [original, setOriginal] = useState(false);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string>();

  const info = comfortInfo(category);
  const color = info?.color ?? colors.accent;
  const hasContent = text.trim().length > 0 || media.hasMedia;
  const canPublish = hasContent && canShareInZone(category, original, media.hasMedia) && !busy;
  const needsMedia = !!info?.needsMedia && !media.hasMedia;

  const publish = async () => {
    if (!user || !category) return;
    setBusy(true);
    setNotice(undefined);
    const target = challengeId ? { category, challengeId } : category;
    const r = media.video
      ? await postService.createVideo(user.id, media.video, text, visibility, target)
      : media.image
        ? await postService.createImage(user.id, media.image, text, visibility, target)
        : await postService.createText(user.id, text.trim(), visibility, target);
    setBusy(false);
    if (!r.ok) return setNotice(r.error);
    router.replace(challengeId ? `/challenge/${challengeId}` : '/comfort');
  };

  return (
    <Screen scroll keyboard>
      <Header title={t('Nueva obra')} />

      <ZText variant="caption" color="textSecondary" style={styles.label}>
        {t('¿Qué vas a compartir?')}
      </ZText>
      <View style={styles.grid}>
        {COMFORT_CATEGORIES.map((c) => {
          const on = category === c.value;
          return (
            <Pressable
              key={c.value}
              onPress={() => setCategory(c.value)}
              accessibilityRole="button"
              accessibilityState={{ selected: on }}
              style={[styles.tile, { borderColor: tint(c.color, on ? 1 : 0.35), backgroundColor: on ? tint(c.color, 0.2) : tint(c.color, 0.06) }]}
            >
              <Ionicons name={c.icon} size={24} color={c.color} />
              <ZText variant="caption" style={styles.tileText}>
                {t(c.label)}
              </ZText>
            </Pressable>
          );
        })}
      </View>

      {!!category && (
        <>
          <View style={[styles.editor, { borderColor: tint(color, 0.35), backgroundColor: tint(color, 0.05) }]}>
            <TextInput
              style={scaleText(styles.input)}
              placeholder={category === 'writing' || category === 'ideas' ? t('Escribe aquí…') : t('Cuéntanos sobre tu obra (opcional)')}
              placeholderTextColor={colors.textSecondary}
              selectionColor={color}
              multiline
              maxLength={MAX_LENGTH}
              value={text}
              onChangeText={setText}
              textAlignVertical="top"
            />
          </View>

          {!!media.image && (
            <View style={styles.preview}>
              <Image source={{ uri: media.image }} style={StyleSheet.absoluteFill} contentFit="cover" />
              <RemoveButton onPress={media.clear} label={t('Quitar foto')} />
            </View>
          )}
          {!!media.video && (
            <View style={styles.preview}>
              <VideoPreview uri={media.video.uri} />
              <RemoveButton onPress={media.clear} label={t('Quitar video')} />
            </View>
          )}

          <View style={styles.mediaRow}>
            <MediaButton icon="image-outline" color={color} label={media.image ? t('Cambiar foto') : t('Foto')} onPress={media.pickImage} />
            <MediaButton icon="videocam-outline" color={color} label={media.video ? t('Cambiar video') : t('Video')} onPress={media.pickVideo} />
          </View>
          {needsMedia && (
            <ZText variant="caption" color="danger" style={styles.hint}>
              {t('Para esta categoría agrega una foto o un video.')}
            </ZText>
          )}
          {!!media.notice && <FormNotice message={media.notice} />}

          <ZText variant="caption" color="textSecondary" style={styles.label}>
            {t('¿Quién puede verla?')}
          </ZText>
          <View style={styles.row}>
            <Chip label={t('Todos')} selected={visibility === 'public'} onPress={() => setVisibility('public')} />
            <Chip label={t('Solo seguidores')} selected={visibility === 'followers'} onPress={() => setVisibility('followers')} />
          </View>

          <View style={styles.original}>
            <Checkbox checked={original} onChange={setOriginal}>
              {t('Esta obra es mía o tengo permiso para compartirla')}
            </Checkbox>
          </View>
          <ZText variant="small" color="textMuted" style={styles.hint}>
            {t('En Zona solo se comparten obras propias o con permiso. No se permite contenido sexual explícito. Si ves contenido robado, puedes reportarlo.')}
          </ZText>
          <ZText variant="small" color="textMuted" style={styles.hint}>
            {t('Tu obra también aparecerá en el feed de Inicio.')}
          </ZText>

          {!!notice && <FormNotice message={notice} />}
          <ZButton title={t('Compartir obra')} disabled={!canPublish} loading={busy} onPress={publish} style={styles.publish} />
        </>
      )}
    </Screen>
  );
}

function RemoveButton({ onPress, label }: { onPress: () => void; label: string }) {
  return (
    <Pressable style={styles.remove} onPress={onPress} accessibilityRole="button" accessibilityLabel={label}>
      <Ionicons name="close" size={18} color={onMedia} />
    </Pressable>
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

function MediaButton({ icon, label, color, onPress }: { icon: keyof typeof Ionicons.glyphMap; label: string; color: string; onPress: () => void }) {
  return (
    <Pressable style={[styles.mediaBtn, { borderColor: tint(color, 0.45) }]} onPress={onPress} accessibilityRole="button">
      <Ionicons name={icon} size={22} color={color} />
      <ZText variant="caption" style={styles.mediaLabel}>
        {label}
      </ZText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  label: { marginTop: spacing.lg, marginBottom: spacing.sm },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  tile: { width: '31.5%', alignItems: 'center', paddingVertical: spacing.lg, borderRadius: 18, borderWidth: 1 },
  tileText: { marginTop: 6, textAlign: 'center', fontFamily: fonts.medium },
  editor: { marginTop: spacing.xl, borderRadius: 18, borderWidth: 1, padding: spacing.md },
  input: { minHeight: 120, maxHeight: 240, color: colors.text, fontFamily: fonts.regular, fontSize: 16, lineHeight: 24 },
  preview: { marginTop: spacing.lg, aspectRatio: 4 / 3, borderRadius: radius.lg, overflow: 'hidden', backgroundColor: colors.surface },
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
  mediaRow: { flexDirection: 'row', gap: spacing.md, marginTop: spacing.lg },
  mediaBtn: { flex: 1, height: 52, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderRadius: radius.lg },
  mediaLabel: { marginLeft: spacing.sm, fontFamily: fonts.medium },
  row: { flexDirection: 'row' },
  original: { marginTop: spacing.xl },
  hint: { marginTop: spacing.md },
  publish: { marginTop: spacing.xl, marginBottom: spacing.xl },
});
