// Reportar un problema o enviar un comentario: llega a la bandeja "Comentarios" del panel de moderación.
import { useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';
import { Chip, FormNotice, Header, Screen, ZButton, ZText } from '@/components';
import Constants from 'expo-constants';
import { router } from 'expo-router';
import { sendFeedback } from '@/services/reportService';
import { colors, fonts, radius, spacing } from '@/theme';
import { useT } from '@/i18n/useT';
import { scaleText } from '@/theme/textScale';

const CATEGORIES = ['Error de la app', 'Cuenta', 'Mensajes', 'Publicaciones', 'Seguridad', 'Otro'];
const MAX = 1000;

export default function ReportProblemScreen() {
  const t = useT();
  const [category, setCategory] = useState<string>();
  const [text, setText] = useState('');
  const [error, setError] = useState<string>();
  const [notice, setNotice] = useState<string>();
  const [busy, setBusy] = useState(false);

  const send = async () => {
    if (!category) return setError(t('Elige una categoría'));
    if (text.trim().length < 10) return setError(t('Describe el problema (mínimo 10 caracteres)'));
    setError(undefined);
    setBusy(true);
    const r = await sendFeedback(category, text.trim(), Constants.expoConfig?.version ?? '');
    setBusy(false);
    if (!r.ok) return setError(r.error);
    setNotice(t('¡Gracias! Recibimos tu mensaje y lo revisaremos.'));
    setText('');
    setCategory(undefined);
    setTimeout(() => router.back(), 1600);
  };

  return (
    <Screen scroll keyboard>
      <Header title={t('Reportar problema')} />
      <ZText color="textSecondary" style={styles.intro}>
        {t('Cuéntanos qué pasó. Revisaremos tu reporte lo antes posible.')}
      </ZText>

      <ZText variant="caption" color="textSecondary" style={styles.label}>
        {t('CATEGORÍA')}
      </ZText>
      <View style={styles.chips}>
        {CATEGORIES.map((c) => (
          <View key={c} style={styles.chip}>
            <Chip label={t(c)} selected={category === c} onPress={() => setCategory(c)} />
          </View>
        ))}
      </View>

      <ZText variant="caption" color="textSecondary" style={styles.label}>
        {t('DESCRIPCIÓN')}
      </ZText>
      <TextInput
        style={scaleText(styles.input)}
        placeholder={t('¿Qué estabas haciendo cuando ocurrió?')}
        placeholderTextColor={colors.textSecondary}
        selectionColor={colors.text}
        multiline
        maxLength={MAX}
        value={text}
        onChangeText={setText}
        textAlignVertical="top"
      />
      <ZText variant="small" color="textMuted" style={styles.counter}>
        {text.length}/{MAX}
      </ZText>

      {!!error && <FormNotice tone="error" message={error} />}
      {!!notice && <FormNotice message={notice} />}
      <ZButton title={t('Enviar reporte')} onPress={() => void send()} loading={busy} style={styles.button} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  intro: { marginVertical: spacing.lg },
  label: { letterSpacing: 1, marginBottom: spacing.sm },
  chips: { flexDirection: 'row', flexWrap: 'wrap', marginBottom: spacing.lg },
  chip: { marginBottom: spacing.sm },
  input: {
    minHeight: 140,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    padding: spacing.lg,
    color: colors.text,
    fontFamily: fonts.regular,
    fontSize: 15,
  },
  counter: { alignSelf: 'flex-end', marginTop: spacing.xs },
  button: { marginTop: spacing.md, marginBottom: spacing.xxl },
});
