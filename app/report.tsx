// Reportar una publicación, comentario o usuario. El reporte lo recibe el equipo de ZONE.
import { useState } from 'react';
import { StyleSheet, TextInput } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { FormNotice, Header, Screen, ZButton, ZText } from '@/components';
import { RadioGroup } from '@/components/SettingsRows';
import { REPORT_REASONS, reportService, type ReportReason } from '@/services/reportService';
import type { ReportTarget } from '@/types';
import { colors, fonts, radius, spacing } from '@/theme';
import { ZAlert } from '@/components/ZAlert';

const TITLES: Record<string, string> = {
  post: 'Reportar publicación',
  comment: 'Reportar comentario',
  user: 'Reportar usuario',
  message: 'Reportar mensaje',
  conversation: 'Reportar conversación',
};

export default function ReportScreen() {
  const { type, id } = useLocalSearchParams<{ type: ReportTarget; id: string }>();
  const [reason, setReason] = useState<ReportReason>('spam');
  const [details, setDetails] = useState('');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string>();

  const submit = async () => {
    if (!type || !id) return;
    setBusy(true);
    setNotice(undefined);
    const r = await reportService.report(type, id, reason, details);
    setBusy(false);
    if (!r.ok) return setNotice(r.error);
    ZAlert.alert('Gracias por avisarnos', 'Revisaremos tu reporte. La otra persona no sabrá que fuiste tú.', [
      { text: 'Aceptar', onPress: () => router.back() },
    ]);
  };

  return (
    <Screen scroll keyboard>
      <Header title={TITLES[type ?? 'post'] ?? 'Reportar'} />
      <ZText color="textSecondary" style={styles.intro}>
        ¿Por qué quieres reportarlo?
      </ZText>
      <RadioGroup options={REPORT_REASONS} value={reason} onChange={setReason} />

      <ZText variant="caption" color="textSecondary" style={styles.label}>
        Detalles (opcional)
      </ZText>
      <TextInput
        style={styles.input}
        placeholder="Cuéntanos qué pasó…"
        placeholderTextColor={colors.textSecondary}
        selectionColor={colors.text}
        value={details}
        onChangeText={setDetails}
        maxLength={500}
        multiline
        textAlignVertical="top"
      />

      {!!notice && <FormNotice message={notice} />}
      <ZButton title="Enviar reporte" onPress={submit} loading={busy} style={styles.button} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  intro: { marginVertical: spacing.lg },
  label: { marginTop: spacing.xl, marginBottom: spacing.sm },
  input: {
    minHeight: 100,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    color: colors.text,
    fontFamily: fonts.regular,
    fontSize: 15,
  },
  button: { marginTop: spacing.xl, marginBottom: spacing.xxl },
});
