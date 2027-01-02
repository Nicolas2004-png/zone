// Asistente de ZONE (IA gratuita): un chat sencillo para ideas, textos y dudas. La conversación no se guarda.
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, StyleSheet, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Header, Screen, ZText } from '@/components';
import { aiService, type AiMessage } from '@/services/aiService';
import { useT } from '@/i18n/useT';
import { colors, fonts, radius, spacing } from '@/theme';
import { scaleText } from '@/theme/textScale';
import { KeyboardSafeView } from '@/components/KeyboardSafeView';

const IDEAS = ['Dame ideas para publicar hoy', 'Ayúdame a escribir mi biografía', 'Escribe una frase para una foto de atardecer'];

export default function AssistantScreen() {
  const t = useT();
  const [messages, setMessages] = useState<AiMessage[]>([]);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();
  const [remaining, setRemaining] = useState<number>();
  const list = useRef<FlatList<AiMessage>>(null);

  useEffect(() => {
    void aiService.remaining().then(setRemaining);
  }, []);

  const send = async (raw: string) => {
    const content = raw.trim();
    if (!content || busy) return;
    const next: AiMessage[] = [...messages, { role: 'user', content }];
    setMessages(next);
    setText('');
    setError(undefined);
    setBusy(true);
    const r = await aiService.ask('chat', next);
    setBusy(false);
    if (r.ok) {
      setMessages([...next, { role: 'assistant', content: r.text }]);
      setRemaining(r.remaining);
    } else setError(r.error);
  };

  useEffect(() => {
    setTimeout(() => list.current?.scrollToEnd({ animated: true }), 80);
  }, [messages.length, busy]);

  return (
    <Screen padded={false}>
      <Header title={t('Asistente ZONE')} />
      <KeyboardSafeView style={styles.flex}>
        <FlatList
          ref={list}
          data={messages}
          keyExtractor={(_, i) => String(i)}
          contentContainerStyle={styles.list}
          ListHeaderComponent={
            <View style={styles.intro}>
              <View style={styles.badge}>
                <Ionicons name="sparkles" size={22} color={colors.onAccent} />
              </View>
              <ZText variant="heading" center>
                {t('Hola, soy el asistente de ZONE')}
              </ZText>
              <ZText color="textSecondary" center>
                {t('Pregúntame por ideas para publicar, ayuda para escribir o dudas generales.')}
              </ZText>
              <ZText variant="caption" color="textMuted" center>
                {t('Es una inteligencia artificial y puede equivocarse. Lo que escribes aquí se envía a un servicio externo para responderte: no compartas datos privados.')}
              </ZText>
              {messages.length === 0 && (
                <View style={styles.ideas}>
                  {IDEAS.map((i) => (
                    <Pressable key={i} style={styles.idea} onPress={() => void send(t(i))} accessibilityRole="button">
                      <ZText variant="caption">{t(i)}</ZText>
                    </Pressable>
                  ))}
                </View>
              )}
            </View>
          }
          renderItem={({ item }) => (
            <View style={[styles.bubble, item.role === 'user' ? styles.mine : styles.theirs]}>
              <ZText style={item.role === 'user' ? { color: colors.onAccent } : undefined} selectable>
                {item.content}
              </ZText>
            </View>
          )}
          ListFooterComponent={
            <>
              {busy && <ActivityIndicator color={colors.text} style={styles.loader} />}
              {!!error && (
                <ZText color="danger" center style={styles.error}>
                  {error}
                </ZText>
              )}
            </>
          }
        />
        {remaining !== undefined && (
          <ZText variant="small" color="textMuted" center style={styles.left}>
            {t('Te quedan {n} consultas hoy', { n: remaining })}
          </ZText>
        )}
        <View style={styles.bar}>
          <TextInput
            style={scaleText(styles.input)}
            placeholder={t('Escribe tu pregunta...')}
            placeholderTextColor={colors.textSecondary}
            selectionColor={colors.text}
            value={text}
            onChangeText={setText}
            maxLength={1000}
            multiline
            editable={!busy}
          />
          <Pressable
            onPress={() => void send(text)}
            disabled={!text.trim() || busy}
            style={[styles.send, (!text.trim() || busy) && { opacity: 0.4 }]}
            accessibilityRole="button"
            accessibilityLabel={t('Enviar')}
          >
            <Ionicons name="arrow-up" size={20} color={colors.onAccent} />
          </Pressable>
        </View>
      </KeyboardSafeView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  list: { padding: spacing.lg, gap: spacing.md },
  intro: { alignItems: 'center', gap: spacing.sm, marginBottom: spacing.md },
  badge: { width: 48, height: 48, borderRadius: 24, backgroundColor: colors.accent, alignItems: 'center', justifyContent: 'center' },
  ideas: { gap: spacing.sm, marginTop: spacing.md, alignSelf: 'stretch' },
  idea: { borderWidth: 1, borderColor: colors.border, borderRadius: radius.lg, padding: spacing.md, backgroundColor: colors.surface },
  bubble: { maxWidth: '85%', padding: spacing.md, borderRadius: radius.lg },
  mine: { alignSelf: 'flex-end', backgroundColor: colors.accent },
  theirs: { alignSelf: 'flex-start', backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
  loader: { marginTop: spacing.md },
  error: { marginTop: spacing.md },
  left: { marginBottom: spacing.xs },
  bar: { flexDirection: 'row', alignItems: 'flex-end', gap: spacing.sm, paddingHorizontal: spacing.lg, paddingBottom: spacing.md },
  input: {
    flex: 1,
    maxHeight: 120,
    backgroundColor: colors.surfaceElevated,
    borderRadius: radius.lg,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    color: colors.text,
    fontFamily: fonts.regular,
    fontSize: 16,
  },
  send: { width: 42, height: 42, borderRadius: 21, backgroundColor: colors.accent, alignItems: 'center', justifyContent: 'center' },
});
