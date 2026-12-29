// Fila de colecciones dentro de "Guardados": Todos, tus carpetas y "+ Nueva".
import { useState } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import type { Collection } from '@/types';
import { colors, fonts, radius, spacing } from '@/theme';
import { useT } from '@/i18n/useT';
import { Chip } from './Chip';
import { ZButton } from './ZButton';
import { ZText } from './ZText';

type Props = {
  collections: Collection[];
  active?: string;
  onSelect: (id?: string) => void;
  onCreate: (name: string) => Promise<string | undefined>; // devuelve un error, o nada si salió bien
  onLongPress: (c: Collection) => void;
};

export function SavedCollections({ collections, active, onSelect, onCreate, onLongPress }: Props) {
  const t = useT();
  const [adding, setAdding] = useState(false);
  const [name, setName] = useState('');
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);

  const save = async () => {
    if (!name.trim() || busy) return;
    setBusy(true);
    const err = await onCreate(name);
    setBusy(false);
    if (err) return setError(err);
    setName('');
    setError(undefined);
    setAdding(false);
  };

  return (
    <>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row}>
        <Chip label={t('Todos')} selected={!active} onPress={() => onSelect(undefined)} />
        {collections.map((c) => (
          <Pressable key={c.id} onLongPress={() => onLongPress(c)} delayLongPress={350}>
            <View pointerEvents="none">
              <Chip label={c.name} selected={active === c.id} />
            </View>
            <Pressable style={StyleSheet.absoluteFill} onPress={() => onSelect(c.id)} onLongPress={() => onLongPress(c)} accessibilityRole="button" accessibilityLabel={c.name} />
          </Pressable>
        ))}
        <Pressable onPress={() => setAdding(true)} style={styles.add} accessibilityRole="button" accessibilityLabel={t('Nueva colección')}>
          <Ionicons name="add" size={18} color={colors.accent} />
          <ZText variant="caption" color="accent">
            {t('Nueva')}
          </ZText>
        </Pressable>
      </ScrollView>

      <Modal transparent visible={adding} animationType="fade" statusBarTranslucent onRequestClose={() => setAdding(false)}>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.backdrop}>
          <View style={styles.card}>
            <ZText variant="heading" center>
              {t('Nueva colección')}
            </ZText>
            <TextInput
              style={styles.input}
              value={name}
              onChangeText={(v) => {
                setName(v);
                setError(undefined);
              }}
              maxLength={30}
              autoFocus
              placeholder={t('Nombre de la colección')}
              placeholderTextColor={colors.textSecondary}
              selectionColor={colors.accent}
              onSubmitEditing={save}
            />
            {!!error && (
              <ZText variant="caption" color="danger">
                {error}
              </ZText>
            )}
            <ZButton title={t('Crear')} onPress={save} loading={busy} disabled={!name.trim()} />
            <ZButton title={t('Cancelar')} variant="ghost" onPress={() => setAdding(false)} />
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  row: { paddingHorizontal: spacing.lg, paddingVertical: spacing.md, alignItems: 'center' },
  add: { flexDirection: 'row', alignItems: 'center', gap: 2, height: 34, paddingHorizontal: spacing.sm },
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'center', padding: spacing.xl },
  card: { backgroundColor: colors.surface, borderRadius: radius.lg, padding: spacing.xl, gap: spacing.md },
  input: {
    backgroundColor: colors.surfaceElevated,
    borderRadius: radius.lg,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    color: colors.text,
    fontFamily: fonts.regular,
    fontSize: 16,
  },
});
