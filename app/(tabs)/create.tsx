// Crear publicación: texto, foto o video, con visibilidad.
// Publicar texto, foto o video (etapas 7.1 a 7.3).
import { useState } from 'react';
import { Image } from 'expo-image';
import * as MediaLibrary from 'expo-media-library';
import { useVideoPlayer, VideoView } from 'expo-video';
import * as ImagePicker from 'expo-image-picker';
import { router } from 'expo-router';
import { Pressable, StyleSheet, Switch, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Avatar, FormNotice, MentionSuggestions, Screen, ZButton, ZText } from '@/components';
import { applyMention } from '@/utils/mentions';
import { useAuth } from '@/context/AuthContext';
import { postService } from '@/services/postService';
import { aiService } from '@/services/aiService';
import { ZAlert } from '@/components/ZAlert';
import type { PostVisibility } from '@/types';
import { colors, fonts, radius, spacing, onMedia, iconMuted } from '@/theme';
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
  const [allowComments, setAllowComments] = useState(true);
  const [saveCopy, setSaveCopy] = useState(false);
  const [aiBusy, setAiBusy] = useState(false);
  const [pollMode, setPollMode] = useState(false);
  const [pollOptions, setPollOptions] = useState(['', '']);
  const [pollDays, setPollDays] = useState<1 | 3 | 7>(3);
  const [location, setLocation] = useState('');
  const [editLocation, setEditLocation] = useState(false);
  const [chooseMedia, setChooseMedia] = useState(false);
  const { user, profile } = useAuth();

  const askAi = async (mode: 'improve' | 'hashtags') => {
    if (aiBusy || text.trim().length < 8) return;
    setAiBusy(true);
    const r = await aiService.ask(mode, [{ role: 'user', content: text.trim() }]);
    setAiBusy(false);
    if (!r.ok) return ZAlert.alert(t('Asistente ZONE'), r.error);
    if (mode === 'hashtags') {
      setText((cur) => `${cur.trimEnd()}\n\n${r.text}`.slice(0, MAX_LENGTH));
      return;
    }
    ZAlert.alert(t('Texto mejorado'), r.text, [
      { text: t('Cancelar'), style: 'cancel' },
      { text: t('Usar este texto'), onPress: () => setText(r.text.slice(0, MAX_LENGTH)) },
    ]);
  };

  const filledOptions = pollOptions.map((o) => o.trim()).filter(Boolean);
  const canPublish = pollMode
    ? text.trim().length > 0 && filledOptions.length >= 2 && !busy
    : (text.trim().length > 0 || !!image || !!video) && !busy;

  const pickImage = async () => {
    setNotice(undefined);
    const res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 1 });
    if (!res.canceled && res.assets[0]) {
      setImage(res.assets[0].uri);
      setVideo(undefined);
      setChooseMedia(false);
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
    setChooseMedia(false);
  };

  const publish = async () => {
    if (!user) return;
    setBusy(true);
    setNotice(undefined);
    const extras = { location, allowComments };
    const r = pollMode
      ? await postService.createPoll({ question: text.trim(), options: filledOptions, days: pollDays, visibility, allowComments, location })
      : video
      ? await postService.createVideo(user.id, video, text, visibility, undefined, extras)
      : image
        ? await postService.createImage(user.id, image, text, visibility, undefined, extras)
        : await postService.createText(user.id, text.trim(), visibility, undefined, extras);
    setBusy(false);
    if (!r.ok) return setNotice(r.error);
    if (saveCopy && !pollMode && (image || video)) {
      try {
        const perm = await MediaLibrary.requestPermissionsAsync(true);
        if (perm.granted) await MediaLibrary.saveToLibraryAsync((video?.uri ?? image) as string);
      } catch {
        // La publicación ya se hizo; si no se pudo guardar la copia no es grave.
      }
    }
    setText('');
    setImage(undefined);
    setVideo(undefined);
    setLocation('');
    setEditLocation(false);
    setAllowComments(true);
    setSaveCopy(false);
    setPollMode(false);
    setPollOptions(['', '']);
    router.navigate('/home');
  };

  const hasMedia = !!image || !!video;
  const mediaTile = () => setChooseMedia((v) => !v);

  return (
    <Screen keyboard scroll>
      <View style={styles.header}>
        <Pressable onPress={() => (router.canGoBack() ? router.back() : router.navigate('/home'))} hitSlop={12} accessibilityRole="button" accessibilityLabel={t('Cerrar')}>
          <Ionicons name="close" size={28} color={colors.text} />
        </Pressable>
        <ZText variant="title">{t('Crear publicación')}</ZText>
        <ZButton title={t('Publicar')} small disabled={!canPublish} loading={busy} onPress={publish} />
      </View>

      <View style={styles.userRow}>
        <View style={styles.userRing}>
          <Avatar uri={profile?.photo_url} size={48} />
        </View>
        <View style={styles.userText}>
          <ZText variant="bodyStrong" numberOfLines={1}>
            {profile?.display_name ?? ''}
          </ZText>
          <ZText variant="caption" color="textSecondary" numberOfLines={1}>
            @{profile?.username ?? ''}
          </ZText>
        </View>
      </View>

      <View style={styles.inputCard}>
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
        <MentionSuggestions text={text} onPick={(u) => setText((cur) => applyMention(cur, u))} />
        {text.trim().length >= 8 && !pollMode && (
          <View style={styles.aiRow}>
            <Pressable style={styles.aiBtn} onPress={() => void askAi('improve')} disabled={aiBusy} accessibilityRole="button">
              <Ionicons name="sparkles-outline" size={16} color={iconMuted} />
              <ZText variant="caption">{aiBusy ? t('Pensando...') : t('Mejorar texto')}</ZText>
            </Pressable>
            <Pressable style={styles.aiBtn} onPress={() => void askAi('hashtags')} disabled={aiBusy} accessibilityRole="button">
              <Ionicons name="pricetag-outline" size={16} color={iconMuted} />
              <ZText variant="caption">{t('Sugerir temas')}</ZText>
            </Pressable>
          </View>
        )}
        <ZText variant="small" color="textMuted" style={styles.counter}>
          {text.length}/{MAX_LENGTH}
        </ZText>
      </View>

      {!!image && (
        <View style={styles.preview}>
          <Image source={{ uri: image }} style={StyleSheet.absoluteFill} contentFit="cover" />
          <Pressable style={styles.remove} onPress={() => setImage(undefined)} accessibilityRole="button" accessibilityLabel={t('Quitar foto')}>
            <Ionicons name="close" size={18} color={onMedia} />
          </Pressable>
        </View>
      )}
      {!!video && (
        <View style={styles.preview}>
          <VideoPreview uri={video.uri} />
          <Pressable style={styles.remove} onPress={() => setVideo(undefined)} accessibilityRole="button" accessibilityLabel={t('Quitar video')}>
            <Ionicons name="close" size={18} color={onMedia} />
          </Pressable>
        </View>
      )}

      {pollMode && (
        <View style={styles.poll}>
          {pollOptions.map((o, i) => (
            <TextInput
              key={i}
              style={scaleText(styles.pollInput)}
              placeholder={t('Opción {n}', { n: i + 1 })}
              placeholderTextColor={colors.textSecondary}
              selectionColor={colors.accent}
              maxLength={40}
              value={o}
              onChangeText={(v) => setPollOptions((cur) => cur.map((x, j) => (j === i ? v : x)))}
            />
          ))}
          {pollOptions.length < 4 && (
            <Pressable onPress={() => setPollOptions((cur) => [...cur, ''])} accessibilityRole="button" style={styles.addOpt}>
              <Ionicons name="add-circle-outline" size={22} color={colors.accent} />
              <ZText color="accent" style={styles.chooseText}>{t('Añadir opción')}</ZText>
            </Pressable>
          )}
          <View style={styles.days}>
            {([1, 3, 7] as const).map((d) => (
              <Pressable key={d} onPress={() => setPollDays(d)} style={[styles.dayChip, pollDays === d && styles.dayOn]} accessibilityRole="button">
                <ZText variant="caption" style={{ color: pollDays === d ? colors.onAccent : colors.text }}>
                  {d === 1 ? t('1 día') : t('{n} días', { n: d })}
                </ZText>
              </Pressable>
            ))}
          </View>
        </View>
      )}

      {!pollMode && (
      <View style={styles.tiles}>
        <Pressable style={[styles.tile, styles.tileBig]} onPress={mediaTile} accessibilityRole="button">
          <View style={styles.plus}>
            <Ionicons name="add" size={20} color={colors.onAccent} />
          </View>
          <Ionicons name="image-outline" size={34} color={colors.text} />
          <ZText variant="caption" color="textSecondary" center style={styles.tileLabel}>
            {hasMedia ? t('Cambiar foto o video') : t('Agregar foto o video')}
          </ZText>
        </Pressable>
        <Pressable style={[styles.tile, styles.tileSmall]} onPress={() => setEditLocation((v) => !v)} accessibilityRole="button">
          <Ionicons name={location ? 'location' : 'location-outline'} size={30} color={location ? colors.accent : colors.text} />
          <ZText variant="caption" color="textSecondary" center numberOfLines={2} style={styles.tileLabel}>
            {location || t('Agregar ubicación')}
          </ZText>
        </Pressable>
      </View>
      )}

      {chooseMedia && (
        <View style={styles.choose}>
          <Pressable style={styles.chooseBtn} onPress={pickImage} accessibilityRole="button">
            <Ionicons name="image-outline" size={20} color={colors.text} />
            <ZText style={styles.chooseText}>{t('Foto')}</ZText>
          </Pressable>
          <Pressable style={styles.chooseBtn} onPress={pickVideo} accessibilityRole="button">
            <Ionicons name="videocam-outline" size={20} color={colors.text} />
            <ZText style={styles.chooseText}>{t('Video')}</ZText>
          </Pressable>
        </View>
      )}

      {editLocation && (
        <TextInput
          style={scaleText(styles.locationInput)}
          placeholder={t('¿Dónde estás? (ciudad, lugar…)')}
          placeholderTextColor={colors.textSecondary}
          selectionColor={colors.accent}
          maxLength={80}
          value={location}
          onChangeText={setLocation}
          autoFocus
        />
      )}

      <View style={styles.options}>
        <Pressable
          style={styles.optRow}
          onPress={() => setVisibility((v) => (v === 'public' ? 'followers' : 'public'))}
          accessibilityRole="button"
        >
          <Ionicons name="lock-closed-outline" size={24} color={colors.text} />
          <ZText style={styles.optLabel}>{t('Quién puede ver esta publicación')}</ZText>
          <ZText color="accent" style={styles.optValue}>
            {visibility === 'public' ? t('Todos') : t('Solo seguidores')}
          </ZText>
          <Ionicons name="chevron-forward" size={18} color={colors.text} />
        </Pressable>
        <View style={styles.optRow}>
          <Ionicons name="chatbubble-outline" size={24} color={colors.text} />
          <ZText style={styles.optLabel}>{t('Permitir comentarios')}</ZText>
          <Switch
            value={allowComments}
            onValueChange={setAllowComments}
            trackColor={{ false: colors.surfaceElevated, true: colors.accent }}
            thumbColor="#FFFFFF"
          />
        </View>
        <View style={styles.optRow}>
          <Ionicons name="stats-chart-outline" size={24} color={colors.text} />
          <ZText style={styles.optLabel}>{t('Crear encuesta')}</ZText>
          <Switch
            value={pollMode}
            onValueChange={(v) => {
              setPollMode(v);
              if (v) {
                setImage(undefined);
                setVideo(undefined);
              }
            }}
            trackColor={{ false: colors.surfaceElevated, true: colors.accent }}
            thumbColor="#FFFFFF"
          />
        </View>
        <View style={styles.optRow}>
          <Ionicons name="download-outline" size={24} color={colors.text} />
          <ZText style={styles.optLabel}>{t('Guardar en tu dispositivo')}</ZText>
          <Switch
            value={saveCopy}
            onValueChange={setSaveCopy}
            disabled={!hasMedia || pollMode}
            trackColor={{ false: colors.surfaceElevated, true: colors.accent }}
            thumbColor="#FFFFFF"
          />
        </View>
      </View>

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

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingTop: spacing.sm, marginBottom: spacing.xl },
  userRow: { flexDirection: 'row', alignItems: 'center', marginBottom: spacing.lg },
  userRing: { padding: 3, borderRadius: 40, borderWidth: 2.5, borderColor: colors.accent },
  userText: { marginLeft: spacing.md, flex: 1 },
  inputCard: { backgroundColor: colors.surface, borderRadius: 24, borderWidth: 1, borderColor: colors.divider, padding: spacing.lg },
  input: {
    minHeight: 130,
    maxHeight: 260,
    color: colors.text,
    fontFamily: fonts.regular,
    fontSize: 18,
    lineHeight: 25,
    padding: 0,
  },
  counter: { alignSelf: 'flex-end', marginTop: spacing.sm },
  preview: { marginTop: spacing.lg, aspectRatio: 4 / 3, borderRadius: radius.lg, overflow: 'hidden', backgroundColor: colors.surface },
  remove: {
    position: 'absolute', top: spacing.sm, right: spacing.sm, width: 32, height: 32, borderRadius: 16,
    backgroundColor: 'rgba(0,0,0,0.65)', borderWidth: 1, borderColor: colors.borderStrong, alignItems: 'center', justifyContent: 'center',
  },
  tiles: { flexDirection: 'row', alignItems: 'flex-end', gap: spacing.md, marginTop: spacing.lg },
  tile: { backgroundColor: colors.surface, borderRadius: 24, borderWidth: 1, borderColor: colors.divider, alignItems: 'center', justifyContent: 'center', padding: spacing.sm },
  tileBig: { flex: 1.6, height: 132 },
  tileSmall: { flex: 1, height: 106 },
  tileLabel: { marginTop: spacing.sm },
  plus: { position: 'absolute', top: 10, right: 10, width: 28, height: 28, borderRadius: 14, backgroundColor: colors.accent, alignItems: 'center', justifyContent: 'center' },
  aiRow: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.sm },
  aiBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: spacing.md, height: 32, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.border },
  poll: { marginTop: spacing.lg, gap: spacing.sm },
  pollInput: {
    backgroundColor: colors.surface, borderRadius: 16, borderWidth: 1, borderColor: colors.divider,
    paddingHorizontal: spacing.lg, paddingVertical: spacing.md, color: colors.text, fontFamily: fonts.regular, fontSize: 16,
  },
  addOpt: { flexDirection: 'row', alignItems: 'center', paddingVertical: spacing.sm },
  days: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.xs },
  dayChip: { paddingHorizontal: spacing.lg, paddingVertical: spacing.sm, borderRadius: 20, backgroundColor: colors.surfaceElevated },
  dayOn: { backgroundColor: colors.accent },
  choose: { flexDirection: 'row', gap: spacing.md, marginTop: spacing.md },
  chooseBtn: { flex: 1, height: 52, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', borderRadius: radius.lg, borderWidth: 1, borderColor: colors.accent },
  chooseText: { marginLeft: spacing.sm, fontFamily: fonts.medium },
  locationInput: {
    marginTop: spacing.md, backgroundColor: colors.surface, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.divider,
    paddingHorizontal: spacing.lg, paddingVertical: spacing.md, color: colors.text, fontFamily: fonts.regular, fontSize: 16,
  },
  options: { marginTop: spacing.xl, marginBottom: spacing.xxl },
  optRow: { flexDirection: 'row', alignItems: 'center', minHeight: 56 },
  optLabel: { flex: 1, marginLeft: spacing.lg },
  optValue: { marginRight: spacing.xs, fontFamily: fonts.medium },
});
