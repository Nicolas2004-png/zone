// Crear un Momento Único: foto, video corto (hasta 15 s) o texto sobre un fondo de color. Dura 24 horas.
import { useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { Ionicons } from '@expo/vector-icons';
import { FormNotice, Header, Screen, ZButton, ZText } from '@/components';
import { useAuth } from '@/context/AuthContext';
import {
  MOMENT_BACKGROUNDS, MOMENT_MAX_CAPTION, MOMENT_MAX_TEXT, MOMENT_MAX_VIDEO_BYTES, MOMENT_MAX_VIDEO_SECONDS,
  MOMENT_TEXT_COLOR, momentBgColor, type MomentBg,
} from '@/constants/moments';
import { momentService } from '@/services/momentService';
import { useT } from '@/i18n/useT';
import { colors, fonts, radius, spacing, iconFaint } from '@/theme';

type Mode = 'image' | 'video' | 'text';
const MODES: { key: Mode; icon: keyof typeof Ionicons.glyphMap; label: string }[] = [
  { key: 'image', icon: 'image-outline', label: 'Foto' },
  { key: 'video', icon: 'videocam-outline', label: 'Video' },
  { key: 'text', icon: 'text-outline', label: 'Texto' },
];

export default function NewMomentScreen() {
  const t = useT();
  const { user } = useAuth();
  const [mode, setMode] = useState<Mode>('image');
  const [image, setImage] = useState<string>();
  const [video, setVideo] = useState<{ uri: string; mimeType?: string }>();
  const [text, setText] = useState('');
  const [caption, setCaption] = useState('');
  const [bg, setBg] = useState<MomentBg>('zone');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();

  const pick = async () => {
    setError(undefined);
    const res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: [mode === 'image' ? 'images' : 'videos'], quality: 1 });
    if (res.canceled || !res.assets[0]) return;
    const a = res.assets[0];
    if (mode === 'image') return setImage(a.uri);
    if (a.duration && a.duration > MOMENT_MAX_VIDEO_SECONDS * 1000 + 500) {
      return setError(t('El video dura más de {n} segundos. Elige uno más corto.', { n: MOMENT_MAX_VIDEO_SECONDS }));
    }
    if (a.fileSize && a.fileSize > MOMENT_MAX_VIDEO_BYTES) {
      return setError(t('El video pesa más de 20 MB. Elige uno más corto o de menor calidad.'));
    }
    setVideo({ uri: a.uri, mimeType: a.mimeType });
  };

  const ready = mode === 'text' ? text.trim().length > 0 : mode === 'image' ? !!image : !!video;

  const publish = async () => {
    if (!user || !ready || busy) return;
    setBusy(true);
    setError(undefined);
    const r =
      mode === 'text'
        ? await momentService.createText(text, bg)
        : mode === 'image'
          ? await momentService.createImage(user.id, image!, caption)
          : await momentService.createVideo(user.id, video!, caption);
    setBusy(false);
    if (!r.ok) return setError(r.error);
    router.back();
  };

  return (
    <Screen scroll keyboard>
      <Header title={t('Momento Único')} />
      <ZText variant="caption" color="textSecondary" style={styles.hint}>
        {t('Dura 24 horas y lo pueden ver otras personas de ZONE.')}
      </ZText>

      <View style={styles.modes}>
        {MODES.map((m) => {
          const on = mode === m.key;
          return (
            <Pressable key={m.key} style={[styles.mode, on && styles.modeOn]} onPress={() => { setMode(m.key); setError(undefined); }} accessibilityRole="button">
              <Ionicons name={m.icon} size={20} color={on ? colors.onAccent : colors.text} />
              <ZText variant="bodyStrong" style={{ color: on ? colors.onAccent : colors.text }}>
                {t(m.label)}
              </ZText>
            </Pressable>
          );
        })}
      </View>

      {mode === 'text' ? (
        <>
          <View style={[styles.preview, { backgroundColor: momentBgColor(bg) }]}>
            <TextInput
              value={text}
              onChangeText={setText}
              maxLength={MOMENT_MAX_TEXT}
              multiline
              placeholder={t('Escribe algo...')}
              placeholderTextColor="rgba(2,21,10,0.45)"
              style={styles.textInput}
              textAlign="center"
            />
          </View>
          <View style={styles.swatches}>
            {MOMENT_BACKGROUNDS.map((b) => (
              <Pressable
                key={b.key}
                onPress={() => setBg(b.key)}
                style={[styles.swatch, { backgroundColor: b.color }, bg === b.key && styles.swatchOn]}
                accessibilityRole="button"
                accessibilityLabel={b.key}
              />
            ))}
          </View>
          <ZText variant="small" color="textMuted" style={styles.count}>
            {text.length}/{MOMENT_MAX_TEXT}
          </ZText>
        </>
      ) : (
        <>
          <Pressable style={styles.preview2} onPress={pick} accessibilityRole="button">
            {mode === 'image' && image ? (
              <Image source={{ uri: image }} style={StyleSheet.absoluteFill} contentFit="cover" />
            ) : mode === 'video' && video ? (
              <View style={styles.center}>
                <Ionicons name="checkmark-circle" size={40} color={colors.accent} />
                <ZText color="textSecondary" style={styles.centerText}>
                  {t('Video listo. Toca para cambiarlo.')}
                </ZText>
              </View>
            ) : (
              <View style={styles.center}>
                <Ionicons name={mode === 'image' ? 'image-outline' : 'videocam-outline'} size={40} color={iconFaint} />
                <ZText color="textSecondary" style={styles.centerText}>
                  {mode === 'image' ? t('Toca para elegir una foto') : t('Toca para elegir un video (máx. {n} s)', { n: MOMENT_MAX_VIDEO_SECONDS })}
                </ZText>
              </View>
            )}
          </Pressable>
          <TextInput
            value={caption}
            onChangeText={setCaption}
            maxLength={MOMENT_MAX_CAPTION}
            placeholder={t('Agrega un texto (opcional)')}
            placeholderTextColor={colors.textMuted}
            style={styles.caption}
          />
        </>
      )}

      <ZText variant="small" color="textMuted" style={styles.rules}>
        {t('Publica solo contenido propio o con permiso. No se permite contenido explícito ni robado.')}
      </ZText>

      {!!error && <FormNotice tone="error" message={error} />}
      <ZButton title={t('Publicar Momento')} onPress={publish} loading={busy} disabled={!ready} style={styles.button} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  hint: { marginBottom: spacing.md },
  modes: { flexDirection: 'row', gap: spacing.sm, marginBottom: spacing.lg },
  mode: {
    flex: 1,
    flexDirection: 'row',
    gap: 6,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.md,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
  },
  modeOn: { backgroundColor: colors.accent, borderColor: colors.accent },
  preview: {
    height: 320,
    borderRadius: radius.lg,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.lg,
  },
  textInput: { width: '100%', color: MOMENT_TEXT_COLOR, fontFamily: fonts.serifBold, fontSize: 26, lineHeight: 34, textAlignVertical: 'center' },
  swatches: { flexDirection: 'row', justifyContent: 'center', gap: spacing.md, marginTop: spacing.lg },
  swatch: { width: 34, height: 34, borderRadius: 17, borderWidth: 2, borderColor: 'transparent' },
  swatchOn: { borderColor: colors.text },
  count: { textAlign: 'right', marginTop: spacing.sm },
  preview2: {
    height: 320,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  center: { alignItems: 'center', paddingHorizontal: spacing.lg },
  centerText: { marginTop: spacing.sm, textAlign: 'center' },
  caption: {
    marginTop: spacing.md,
    color: colors.text,
    fontFamily: fonts.regular,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
  },
  rules: { marginTop: spacing.md, marginBottom: spacing.sm },
  button: { marginTop: spacing.md, marginBottom: spacing.xl },
});
