// Avisos y menús con el diseño de ZONE (negro + verde), en lugar del cuadro blanco con letras azules del sistema.
// Se usa igual que Alert.alert:  ZAlert.alert('Título', 'Mensaje', [{ text, style, onPress }])
import { useEffect, useState } from 'react';
import { Modal, Pressable, StyleSheet, View } from 'react-native';
import type { AlertButton } from 'react-native';
import { tr } from '@/i18n';
import { colors, spacing } from '@/theme';
import { ZText } from './ZText';

type Payload = { title: string; message?: string; buttons: AlertButton[] };
let show: ((p: Payload | null) => void) | null = null;

export const ZAlert = {
  alert(title: string, message?: string, buttons?: AlertButton[]) {
    const list = buttons && buttons.length ? buttons : [{ text: tr('Entendido') }];
    if (show) show({ title, message, buttons: list });
  },
};

/** Se monta una sola vez en el layout raíz. */
export function ZAlertHost() {
  const [data, setData] = useState<Payload | null>(null);

  useEffect(() => {
    show = setData;
    return () => {
      show = null;
    };
  }, []);

  const press = (b?: AlertButton) => {
    setData(null);
    b?.onPress?.();
  };
  const cancel = data?.buttons.find((b) => b.style === 'cancel');

  if (!data) return null;
  const row = data.buttons.length === 2;

  return (
    <Modal transparent visible animationType="fade" statusBarTranslucent onRequestClose={() => press(cancel)}>
      <Pressable style={styles.backdrop} onPress={() => press(cancel)}>
        <Pressable style={styles.card} onPress={() => {}}>
          <ZText variant="heading" center style={styles.title}>
            {data.title}
          </ZText>
          {!!data.message && (
            <ZText color="textSecondary" center style={styles.message}>
              {data.message}
            </ZText>
          )}
          <View style={[styles.buttons, row && styles.row]}>
            {data.buttons.map((b, i) => {
              const destructive = b.style === 'destructive';
              const isCancel = b.style === 'cancel';
              return (
                <Pressable
                  key={`${b.text}-${i}`}
                  onPress={() => press(b)}
                  accessibilityRole="button"
                  style={({ pressed }) => [
                    styles.btn,
                    row && styles.btnRow,
                    isCancel ? styles.btnCancel : destructive ? styles.btnDanger : styles.btnAction,
                    pressed && { opacity: 0.7 },
                  ]}
                >
                  <ZText
                    variant="bodyStrong"
                    center
                    style={{ color: isCancel ? colors.textSecondary : destructive ? colors.danger : colors.accent }}
                  >
                    {b.text}
                  </ZText>
                </Pressable>
              );
            })}
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.75)', alignItems: 'center', justifyContent: 'center', padding: spacing.xl },
  card: {
    width: '100%',
    maxWidth: 380,
    backgroundColor: colors.surfaceElevated,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.xl,
  },
  title: { marginBottom: spacing.sm },
  message: { marginBottom: spacing.sm },
  buttons: { marginTop: spacing.lg, gap: spacing.sm },
  row: { flexDirection: 'row' },
  btn: { minHeight: 46, borderRadius: 23, alignItems: 'center', justifyContent: 'center', paddingHorizontal: spacing.lg },
  btnRow: { flex: 1 },
  btnAction: { borderWidth: 1, borderColor: colors.accent, backgroundColor: colors.accentSoft },
  btnDanger: { borderWidth: 1, borderColor: colors.danger },
  btnCancel: { borderWidth: 1, borderColor: colors.border },
});
