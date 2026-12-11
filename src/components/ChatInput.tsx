import { useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, fonts, spacing } from '@/theme';
import { ZText } from './ZText';

type Props = {
  onSend: (text: string) => void;
  onAttach?: () => void;
  onEmoji?: () => void;
  onVoice?: () => void;
  /** Mensaje al que se está respondiendo. */
  replyingTo?: string | null;
  onCancelReply?: () => void;
  /** Avisa mientras el usuario escribe (para "escribiendo..."). */
  onTyping?: () => void;
  disabled?: boolean;
};

/** Barra para escribir: adjuntar · campo con emoji · enviar / mensaje de voz. */
export function ChatInput({ onSend, onAttach, onEmoji, onVoice, replyingTo, onCancelReply, onTyping, disabled }: Props) {
  const [text, setText] = useState('');
  const hasText = text.trim().length > 0;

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
            Respondiendo: {replyingTo}
          </ZText>
          <Pressable onPress={onCancelReply} hitSlop={10} accessibilityLabel="Cancelar respuesta">
            <Ionicons name="close" size={18} color={colors.textSecondary} />
          </Pressable>
        </View>
      )}
      <View style={styles.row}>
        {!!onAttach && (
          <Pressable onPress={onAttach} hitSlop={8} accessibilityLabel="Adjuntar" disabled={disabled}>
            <Ionicons name="attach" size={26} color={colors.text} style={styles.attach} />
          </Pressable>
        )}
        <View style={styles.field}>
          <TextInput
            style={styles.input}
            placeholder="Escribe un mensaje..."
            placeholderTextColor={colors.textSecondary}
            selectionColor={colors.text}
            multiline
            maxLength={2000}
            value={text}
            editable={!disabled}
            onChangeText={(t) => {
              setText(t);
              onTyping?.();
            }}
          />
          {!!onEmoji && (
            <Pressable onPress={onEmoji} hitSlop={8} accessibilityLabel="Emojis">
              <Ionicons name="happy-outline" size={22} color={colors.text} />
            </Pressable>
          )}
        </View>
        {hasText ? (
          <Pressable onPress={send} hitSlop={8} accessibilityLabel="Enviar" style={styles.sendBtn}>
            <Ionicons name="send" size={22} color={colors.accent} />
          </Pressable>
        ) : onVoice ? (
          <Pressable onPress={onVoice} hitSlop={8} accessibilityLabel="Mensaje de voz" style={styles.sendBtn} disabled={disabled}>
            <Ionicons name="mic-outline" size={24} color={colors.text} />
          </Pressable>
        ) : (
          <View style={[styles.sendBtn, { opacity: 0.35 }]}>
            <Ionicons name="send" size={22} color={colors.textSecondary} />
          </View>
        )}
      </View>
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
  sendBtn: { marginBottom: 11, marginLeft: 2 },
});
