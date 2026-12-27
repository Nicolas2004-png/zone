// Visor de Momentos Únicos: pantalla completa, barras de progreso, toque para avanzar o retroceder,
// reacciones rápidas y respuesta por mensaje. Quien lo publicó ve quién lo vio.
import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Animated, Easing, FlatList, KeyboardAvoidingView, Modal, Platform, Pressable, StyleSheet, TextInput, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Image } from 'expo-image';
import { useVideoPlayer, VideoView } from 'expo-video';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Avatar, ZText } from '@/components';
import { ZAlert } from '@/components/ZAlert';
import { useAuth } from '@/context/AuthContext';
import { MOMENT_PHOTO_SECONDS, MOMENT_REACTIONS, MOMENT_MAX_VIDEO_SECONDS, MOMENT_TEXT_COLOR, momentBgColor, type MomentReaction } from '@/constants/moments';
import { messageService } from '@/services/messageService';
import { momentService, type Moment, type MomentViewer } from '@/services/momentService';
import { profileService } from '@/services/profileService';
import { timeAgo } from '@/utils/format';
import { useT } from '@/i18n/useT';
import { colors, fonts, radius, spacing, onMedia } from '@/theme';

type AuthorInfo = { username: string; display_name: string; photo_url: string | null };

export default function MomentViewerScreen() {
  const t = useT();
  const { userId } = useLocalSearchParams<{ userId: string }>();
  const { user, profile } = useAuth();
  const insets = useSafeAreaInsets();
  const mine = !!user && user.id === userId;

  const [items, setItems] = useState<Moment[]>([]);
  const [author, setAuthor] = useState<AuthorInfo>();
  const [loading, setLoading] = useState(true);
  const [index, setIndex] = useState(0);
  const [typing, setTyping] = useState(false);
  const [sheet, setSheet] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [viewers, setViewers] = useState<MomentViewer[]>([]);
  const [reply, setReply] = useState('');
  const [toast, setToast] = useState<string>();

  const progress = useRef(new Animated.Value(0)).current;
  const value = useRef(0);
  useEffect(() => {
    const id = progress.addListener(({ value: v }) => {
      value.current = v;
    });
    return () => progress.removeListener(id);
  }, [progress]);

  // ---- Carga ----
  useEffect(() => {
    if (!userId) return;
    let off = false;
    (async () => {
      const r = await momentService.ofAuthor(userId);
      if (off) return;
      if (!r.ok || r.data.length === 0) return router.back();
      setItems(r.data);
      const firstNew = r.data.findIndex((m) => !m.viewed);
      setIndex(firstNew >= 0 ? firstNew : 0);
      setLoading(false);
    })();
    return () => {
      off = true;
    };
  }, [userId]);

  useEffect(() => {
    if (!userId) return;
    let off = false;
    if (mine && profile) setAuthor({ username: profile.username, display_name: profile.display_name, photo_url: profile.photo_url });
    else if (!mine) {
      void profileService.getById(userId).then((p) => {
        if (!off && p) setAuthor({ username: p.username, display_name: p.display_name, photo_url: p.photo_url });
      });
    }
    return () => {
      off = true;
    };
  }, [userId, mine, profile?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const current = items[index];
  const paused = typing || sheet || confirming || loading;
  const duration = (current?.kind === 'video' ? MOMENT_MAX_VIDEO_SECONDS : MOMENT_PHOTO_SECONDS) * 1000;

  const next = useCallback(() => {
    if (index < items.length - 1) setIndex(index + 1);
    else router.back();
  }, [index, items.length]);
  const prev = () => {
    if (index > 0) setIndex(index - 1);
  };

  // Al cambiar de Momento: barra a cero y marcarlo como visto.
  useEffect(() => {
    progress.setValue(0);
    value.current = 0;
    if (current && !mine) void momentService.markViewed(current.id);
  }, [index, current?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  // Avance automático (se detiene al escribir o abrir la lista de espectadores).
  useEffect(() => {
    if (!current || paused) return;
    const anim = Animated.timing(progress, {
      toValue: 1,
      duration: Math.max(200, duration * (1 - value.current)),
      easing: Easing.linear,
      useNativeDriver: false,
    });
    anim.start(({ finished }) => {
      if (finished) next();
    });
    return () => anim.stop();
  }, [index, current?.id, paused, duration, next]); // eslint-disable-line react-hooks/exhaustive-deps

  const react = async (emoji: MomentReaction) => {
    if (!current) return;
    const same = current.my_reaction === emoji;
    const r = await momentService.react(current.id, same ? null : emoji);
    if (!r.ok) return setToast(r.error);
    setItems((all) => all.map((m) => (m.id === current.id ? { ...m, my_reaction: same ? null : emoji } : m)));
    if (!same) setToast(t('Reacción enviada'));
  };

  const sendReply = async () => {
    if (!current || !reply.trim()) return;
    const text = reply;
    setReply('');
    setTyping(false);
    const r = await momentService.reply(current.author_id, text, (cid, content) => messageService.send(cid, { content }));
    setToast(r.ok ? t('Respuesta enviada') : r.error);
  };

  const openViewers = async () => {
    if (!current) return;
    setSheet(true);
    const r = await momentService.viewers(current.id);
    if (r.ok) setViewers(r.data);
  };

  const remove = () => {
    if (!current) return;
    setConfirming(true); // pausa mientras se decide
    ZAlert.alert(t('¿Eliminar este Momento?'), t('Esta acción no se puede deshacer.'), [
      { text: t('Cancelar'), style: 'cancel', onPress: () => setConfirming(false) },
      {
        text: t('Eliminar'),
        style: 'destructive',
        onPress: async () => {
          const r = await momentService.remove(current.id);
          setConfirming(false);
          if (!r.ok) return setToast(r.error);
          const left = items.filter((m) => m.id !== current.id);
          if (left.length === 0) return router.back();
          setItems(left);
          setIndex(Math.min(index, left.length - 1));
        },
      },
    ]);
  };

  useEffect(() => {
    if (!toast) return;
    const id = setTimeout(() => setToast(undefined), 1800);
    return () => clearTimeout(id);
  }, [toast]);

  if (loading || !current) {
    return (
      <View style={styles.root}>
        <ActivityIndicator color={onMedia} />
      </View>
    );
  }

  const name = author?.display_name || author?.username || '';

  return (
    <KeyboardAvoidingView style={styles.root} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      {/* Contenido */}
      <View style={StyleSheet.absoluteFill}>
        {current.kind === 'text' ? (
          <View style={[styles.textBox, { backgroundColor: momentBgColor(current.bg) }]}>
            <ZText style={styles.bigText}>{current.content}</ZText>
          </View>
        ) : current.kind === 'image' && current.media_url ? (
          <Image source={{ uri: current.media_url }} style={StyleSheet.absoluteFill} contentFit="contain" />
        ) : current.media_url ? (
          <MomentVideo key={current.id} uri={current.media_url} paused={paused} onEnd={next} />
        ) : null}
      </View>

      {/* Zonas de toque: izquierda = atrás, derecha = adelante */}
      <View style={[StyleSheet.absoluteFill, styles.tapRow]} pointerEvents="box-none">
        <Pressable style={styles.tapLeft} onPress={prev} accessibilityLabel={t('Anterior')} />
        <Pressable style={styles.tapRight} onPress={next} accessibilityLabel={t('Siguiente')} />
      </View>

      {/* Barras de progreso y cabecera */}
      <View style={[styles.top, { paddingTop: insets.top + spacing.sm }]} pointerEvents="box-none">
        <View style={styles.bars}>
          {items.map((m, i) => (
            <View key={m.id} style={styles.barBg}>
              {i < index ? (
                <View style={[styles.barFill, { width: '100%' }]} />
              ) : i === index ? (
                <Animated.View style={[styles.barFill, { width: progress.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] }) }]} />
              ) : null}
            </View>
          ))}
        </View>
        <View style={styles.header}>
          <Avatar uri={author?.photo_url} size={34} />
          <View style={styles.headerText}>
            <ZText variant="bodyStrong" numberOfLines={1} style={styles.shadow}>
              {name}
            </ZText>
            <ZText variant="small" style={styles.shadow}>
              {timeAgo(current.created_at)}
            </ZText>
          </View>
          {mine && (
            <Pressable onPress={remove} hitSlop={12} accessibilityRole="button" accessibilityLabel={t('Eliminar')}>
              <Ionicons name="trash-outline" size={22} color={onMedia} />
            </Pressable>
          )}
          <Pressable onPress={() => router.back()} hitSlop={12} accessibilityRole="button" accessibilityLabel={t('Cerrar')} style={styles.close}>
            <Ionicons name="close" size={28} color={onMedia} />
          </Pressable>
        </View>
      </View>

      {/* Texto del Momento (foto o video) */}
      {current.kind !== 'text' && !!current.content && (
        <View style={styles.captionBox} pointerEvents="none">
          <ZText style={styles.shadow}>{current.content}</ZText>
        </View>
      )}

      {/* Pie */}
      <View style={[styles.bottom, { paddingBottom: insets.bottom + spacing.md }]}>
        {mine ? (
          <Pressable style={styles.views} onPress={openViewers} accessibilityRole="button">
            <Ionicons name="eye-outline" size={20} color={onMedia} />
            <ZText variant="bodyStrong" style={styles.shadow}>
              {t('{n} vistas', { n: current.view_count })}
            </ZText>
          </Pressable>
        ) : (
          <>
            <View style={styles.reactions}>
              {MOMENT_REACTIONS.map((e) => (
                <Pressable key={e} onPress={() => react(e)} style={[styles.react, current.my_reaction === e && styles.reactOn]} accessibilityRole="button">
                  <ZText style={styles.emoji}>{e}</ZText>
                </Pressable>
              ))}
            </View>
            <View style={styles.replyRow}>
              <TextInput
                value={reply}
                onChangeText={setReply}
                onFocus={() => setTyping(true)}
                onBlur={() => setTyping(false)}
                placeholder={t('Responde a este Momento...')}
                placeholderTextColor="rgba(255,255,255,0.6)"
                style={styles.replyInput}
                maxLength={500}
                returnKeyType="send"
                onSubmitEditing={sendReply}
              />
              {!!reply.trim() && (
                <Pressable onPress={sendReply} hitSlop={10} accessibilityRole="button" accessibilityLabel={t('Enviar')}>
                  <Ionicons name="send" size={22} color={colors.accent} />
                </Pressable>
              )}
            </View>
          </>
        )}
      </View>

      {!!toast && (
        <View style={styles.toast} pointerEvents="none">
          <ZText variant="caption" style={{ color: onMedia }}>{toast}</ZText>
        </View>
      )}

      {/* Quién lo vio */}
      <Modal visible={sheet && mine} transparent animationType="slide" onRequestClose={() => setSheet(false)}>
        <Pressable style={styles.backdrop} onPress={() => setSheet(false)} />
        <View style={[styles.sheet, { paddingBottom: insets.bottom + spacing.md }]}>
          <ZText variant="heading" style={styles.sheetTitle}>
            {t('Quién lo vio')}
          </ZText>
          <FlatList
            data={viewers}
            keyExtractor={(v) => v.user_id}
            ListEmptyComponent={<ZText color="textSecondary">{t('Todavía nadie lo ha visto.')}</ZText>}
            renderItem={({ item }) => (
              <View style={styles.viewer}>
                <Avatar uri={item.photo_url} size={38} />
                <View style={styles.headerText}>
                  <ZText variant="bodyStrong" numberOfLines={1}>
                    {item.display_name || item.username}
                  </ZText>
                  <ZText variant="caption" color="textMuted">
                    @{item.username} · {timeAgo(item.viewed_at)}
                  </ZText>
                </View>
                {!!item.emoji && <ZText style={styles.emoji}>{item.emoji}</ZText>}
              </View>
            )}
          />
        </View>
      </Modal>
    </KeyboardAvoidingView>
  );
}

function MomentVideo({ uri, paused, onEnd }: { uri: string; paused: boolean; onEnd: () => void }) {
  const player = useVideoPlayer(uri, (p) => {
    p.loop = false;
    p.play();
  });
  useEffect(() => {
    if (paused) player.pause();
    else player.play();
  }, [paused, player]);
  useEffect(() => {
    const sub = player.addListener('playToEnd', onEnd);
    return () => sub.remove();
  }, [player, onEnd]);
  return <VideoView player={player} style={StyleSheet.absoluteFill} contentFit="contain" nativeControls={false} />;
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#000', justifyContent: 'center' },
  textBox: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: spacing.xl },
  bigText: { color: MOMENT_TEXT_COLOR, fontFamily: fonts.serifBold, fontSize: 30, lineHeight: 38, textAlign: 'center' },
  tapRow: { flexDirection: 'row' },
  tapLeft: { flex: 1 },
  tapRight: { flex: 2 },
  top: { position: 'absolute', top: 0, left: 0, right: 0, paddingHorizontal: spacing.md },
  bars: { flexDirection: 'row', gap: 4 },
  barBg: { flex: 1, height: 3, borderRadius: 2, backgroundColor: 'rgba(255,255,255,0.3)', overflow: 'hidden' },
  barFill: { height: 3, backgroundColor: onMedia },
  header: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginTop: spacing.md },
  headerText: { flex: 1 },
  close: { marginLeft: spacing.sm },
  shadow: { color: onMedia, textShadowColor: 'rgba(0,0,0,0.6)', textShadowRadius: 4, textShadowOffset: { width: 0, height: 1 } },
  captionBox: { position: 'absolute', left: spacing.lg, right: spacing.lg, bottom: 150 },
  bottom: { position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: spacing.md, gap: spacing.sm },
  views: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, alignSelf: 'center', padding: spacing.sm },
  reactions: { flexDirection: 'row', justifyContent: 'center', gap: spacing.md },
  react: { width: 48, height: 48, borderRadius: 24, backgroundColor: 'rgba(0,0,0,0.45)', alignItems: 'center', justifyContent: 'center' },
  reactOn: { backgroundColor: colors.accentSoft, borderWidth: 1.5, borderColor: colors.accent },
  emoji: { fontSize: 24, lineHeight: 30 },
  replyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.5)',
    backgroundColor: 'rgba(0,0,0,0.35)',
    borderRadius: radius.pill,
    paddingHorizontal: spacing.md,
  },
  replyInput: { flex: 1, color: onMedia, fontFamily: fonts.regular, paddingVertical: spacing.md },
  toast: { position: 'absolute', alignSelf: 'center', top: '45%', backgroundColor: 'rgba(0,0,0,0.75)', paddingHorizontal: spacing.lg, paddingVertical: spacing.sm, borderRadius: radius.pill },
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)' },
  sheet: { maxHeight: '60%', backgroundColor: colors.surface, borderTopLeftRadius: radius.lg, borderTopRightRadius: radius.lg, padding: spacing.lg },
  sheetTitle: { marginBottom: spacing.md },
  viewer: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingVertical: spacing.sm },
});
