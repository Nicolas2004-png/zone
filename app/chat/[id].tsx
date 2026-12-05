// Conversación privada (diseño: mensajes.png, pantalla central).
// FASE 4: diseño. FASE 9: mensajes en tiempo real, estados de lectura, "escribiendo...", multimedia.
import { useState } from 'react';
import { FlatList, KeyboardAvoidingView, Platform, Pressable, StyleSheet, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Avatar, ChatInput, EmptyState, FormNotice, IconButton, MessageBubble, ZText } from '@/components';
import type { Message } from '@/types';
import { colors, spacing } from '@/theme';

export default function ChatScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [notice, setNotice] = useState<string>();
  // FASE 9: const { conversation, other, messages, send, typing } = useConversation(id);
  const messages: Message[] = [];
  const title = 'Conversación';

  const pending = (what: string) => setNotice(`${what} se activa en la Fase 9.`);

  return (
    <SafeAreaView style={styles.root} edges={['top', 'bottom']}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} hitSlop={12} accessibilityLabel="Volver">
          <Ionicons name="chevron-back" size={26} color={colors.text} />
        </Pressable>
        <Pressable style={styles.person} accessibilityRole="button">
          <Avatar size={44} />
          <View style={styles.personText}>
            <ZText variant="heading" numberOfLines={1}>
              {title}
            </ZText>
            <ZText variant="caption" color="textSecondary" numberOfLines={1}>
              ID: {id}
            </ZText>
          </View>
        </Pressable>
        <View style={styles.actions}>
          <IconButton name="call-outline" label="Llamada de voz" onPress={() => pending('Las llamadas')} />
          <IconButton name="videocam-outline" label="Videollamada" onPress={() => pending('Las videollamadas')} />
        </View>
      </View>

      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <FlatList
          data={messages}
          inverted={messages.length > 0}
          keyExtractor={(m) => m.id}
          renderItem={({ item }) => <MessageBubble message={item} mine={false} />}
          contentContainerStyle={messages.length === 0 && styles.emptyContainer}
          ListEmptyComponent={
            <EmptyState icon="chatbubble-ellipses-outline" title="Sin mensajes" message="Envía el primer mensaje de esta conversación." />
          }
        />
        {!!notice && (
          <View style={styles.notice}>
            <FormNotice message={notice} />
          </View>
        )}
        <ChatInput
          onSend={() => pending('El envío de mensajes')}
          onAttach={() => pending('Adjuntar fotos y archivos')}
          onEmoji={() => setNotice('Usa el botón de emojis de tu teclado. El selector propio llega en la Fase 9.')}
          onVoice={() => pending('Los mensajes de voz')}
        />
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  flex: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.divider,
  },
  person: { flex: 1, flexDirection: 'row', alignItems: 'center', marginLeft: spacing.sm },
  personText: { marginLeft: spacing.md, flexShrink: 1 },
  actions: { flexDirection: 'row', gap: spacing.lg, marginLeft: spacing.sm },
  emptyContainer: { flexGrow: 1, justifyContent: 'center' },
  notice: { paddingHorizontal: spacing.lg },
});
