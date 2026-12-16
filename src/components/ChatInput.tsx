import { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import {
  RecordingPresets, requestRecordingPermissionsAsync, setAudioModeAsync, useAudioRecorder, useAudioRecorderState,
} from 'expo-audio';
import { useT } from '@/i18n/useT';
import { colors, fonts, spacing } from '@/theme';
import { ZText } from './ZText';
import { scaleText } from '@/theme/textScale';

type Props = {
  onSend: (text: string) => void;
  onAttach?: () => void;
  onEmoji?: () => void;
  /** Se llama con la nota de voz grabada. Si no se pasa, el botón de micrófono no aparece. */
  onVoiceMessage?: (r: { uri: string; seconds: number }) => void;
  /** Avisos (por ejemplo, permiso de micrófono denegado). */
  onNotice?: (message: string) => void;
  /** Mensaje al que se está respondiendo. */
  replyingTo?: string | null;
  onCancelReply?: () => void;
  /** Avisa mientras el usuario escribe (para "escribiendo..."). */
  onTyping?: () => void;
  disabled?: boolean;
};

/** Barra para escribir: adjuntar · campo con emoji · enviar / mensaje de voz. */
export function ChatInput({ onSend, onAttach, onEmoji, onVoiceMessage, onNotice, replyingTo, onCancelReply, onTyping, disabled }: Props) {
  const t = useT();
  const [text, setText] = useState('');
  const hasText = text.trim().length > 0;
  const [recording, setRecording] = useState(false);

  const send = () => {
    if (!hasText) return;
    onSend(text.trim());
    setText('');
  };

  return (
    <View style={styles.container}>
      {!!replyingTo && (
        <View style={styles.reply}>
          <Ionicons name="return-up-forward-outline" size={16} color={colors.textSecondary} />
          <ZText variant="caption" color="textSecondary" numberOfLines={1} style={styles.replyText}>
            {t('Respondiendo:')} {replyingTo}
          </ZText>
          <Pressable onPress={onCancelReply} hitSlop={10} accessibilityLabel={t('Cancelar respuesta')}>
            <Ionicons name="close" size={18} color={colors.textSecondary} />
          </Pressable>
        </View>
      )}
      {recording && onVoiceMessage ? (
        <VoiceBar
          onCancel={() => setRecording(false)}
          onDone={(r) => {
            setRecording(false);
            onVoiceMessage(r);
          }}
          onNotice={onNotice}
        />
      ) : (
      <View style={styles.row}>
        {!!onAttach && (
          <Pressable onPress={onAttach} hitSlop={8} accessibilityLabel={t('Adjuntar')} disabled={disabled}>
            <Ionicons name="attach" size={26} color={colors.text} style={styles.attach} />
          </Pressable>
        )}
        <View style={styles.field}>
          <TextInput
            style={scaleText(styles.input)}
            placeholder={t('Escribe un mensaje...')}
            placeholderTextColor={colors.textSecondary}
            selectionColor={colors.text}
            multiline
            maxLength={2000}
            value={text}
            editable={!disabled}
            onChangeText={(v) => {
              setText(v);
              onTyping?.();
            }}
          />
          {!!onEmoji && (
            <Pressable onPress={onEmoji} hitSlop={8} accessibilityLabel={t('Emojis')}>
              <Ionicons name="happy-outline" size={22} color={colors.text} />
            </Pressable>
          )}
        </View>
        {hasText ? (
          <Pressable onPress={send} hitSlop={8} accessibilityLabel={t('Enviar')} style={styles.sendBtn}>
            <Ionicons name="send" size={22} color={colors.accent} />
          </Pressable>
        ) : onVoiceMessage ? (
          <Pressable onPress={() => setRecording(true)} hitSlop={8} accessibilityLabel={t('Mensaje de voz')} style={styles.sendBtn} disabled={disabled}>
            <Ionicons name="mic-outline" size={24} color={colors.text} />
          </Pressable>
        ) : (
          <View style={[styles.sendBtn, { opacity: 0.35 }]}>
            <Ionicons name="send" size={22} color={colors.textSecondary} />
          </View>
        )}
      </View>
      )}
    </View>
  );
}

const MAX_VOICE_SECONDS = 180;

/** Barra de grabación: punto rojo + tiempo, cancelar (papelera) y enviar. */
function VoiceBar({
  onCancel, onDone, onNotice,
}: { onCancel: () => void; onDone: (r: { uri: string; seconds: number }) => void; onNotice?: (m: string) => void }) {
  const t = useT();
  const recorder = useAudioRecorder(RecordingPresets.LOW_QUALITY);
  const state = useAudioRecorderState(recorder, 250);
  const started = useRef(false);
  const finished = useRef(false);

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const perm = await requestRecordingPermissionsAsync();
        if (!perm.granted) {
          onNotice?.(t('Permite el acceso al micrófono en los ajustes del teléfono para enviar notas de voz.'));
          return onCancel();
        }
        await setAudioModeAsync({ allowsRecording: true, playsInSilentMode: true });
        await recorder.prepareToRecordAsync();
        if (!alive) return;
        recorder.record();
        started.current = true;
      } catch {
        onNotice?.(t('No se pudo iniciar la grabación.'));
        onCancel();
      }
    })();
    return () => {
      alive = false;
      if (started.current && !finished.current) void recorder.stop().catch(() => {});
      void setAudioModeAsync({ allowsRecording: false }).catch(() => {});
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const seconds = Math.floor((state.durationMillis ?? 0) / 1000);

  const finish = async (send: boolean) => {
    if (finished.current) return;
    finished.current = true;
    try {
      if (started.current) await recorder.stop();
    } catch {
      /* ya estaba detenida */
    }
    const uri = recorder.uri;
    if (!send) return onCancel();
    if (!uri || seconds < 1) {
      onNotice?.(t('La nota de voz es muy corta. Mantén la grabación al menos un segundo.'));
      return onCancel();
    }
    onDone({ uri, seconds });
  };

  useEffect(() => {
    if (seconds >= MAX_VOICE_SECONDS) void finish(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [seconds]);

  return (
    <View style={styles.row}>
      <Pressable onPress={() => void finish(false)} hitSlop={8} accessibilityLabel={t('Cancelar grabación')} style={styles.voiceBtn}>
        <Ionicons name="trash-outline" size={24} color={colors.danger} />
      </Pressable>
      <View style={[styles.field, styles.voiceField]}>
        <View style={styles.dot} />
        <ZText style={styles.timer}>
          {Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, '0')}
        </ZText>
        <ZText variant="caption" color="textSecondary">
          {t('Grabando…')}
        </ZText>
      </View>
      <Pressable onPress={() => void finish(true)} hitSlop={8} accessibilityLabel={t('Enviar nota de voz')} style={styles.voiceBtn}>
        <Ionicons name="send" size={22} color={colors.accent} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.divider,
    paddingHorizontal: spacing.md,
    paddingTop: spacing.sm,
    paddingBottom: spacing.sm,
    backgroundColor: colors.background,
  },
  reply: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: spacing.sm, paddingBottom: spacing.sm },
  replyText: { flex: 1, marginHorizontal: spacing.sm },
  row: { flexDirection: 'row', alignItems: 'flex-end' },
  attach: { transform: [{ rotate: '45deg' }], marginBottom: 9 },
  field: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 46,
    marginHorizontal: spacing.sm,
    paddingHorizontal: spacing.lg,
    borderRadius: 23,
    borderWidth: 1,
    borderColor: colors.border,
  },
  input: {
    flex: 1,
    color: colors.text,
    fontFamily: fonts.regular,
    fontSize: 15,
    maxHeight: 110,
    paddingVertical: spacing.sm,
  },
  voiceBtn: { marginBottom: 11, paddingHorizontal: 2 },
  voiceField: { paddingVertical: spacing.sm },
  dot: { width: 10, height: 10, borderRadius: 5, backgroundColor: colors.danger, marginRight: spacing.sm },
  timer: { marginRight: spacing.md },
  sendBtn: { marginBottom: 11, marginLeft: 2 },
});
