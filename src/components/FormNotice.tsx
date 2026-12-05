import { StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { borderWidth, colors, radius, spacing } from '@/theme';
import { ZText } from './ZText';

type Props = {
  message: string;
  tone?: 'info' | 'error' | 'success';
};

/** Aviso dentro de un formulario (error del servidor, confirmación, información). */
export function FormNotice({ message, tone = 'info' }: Props) {
  const icon = tone === 'error' ? 'alert-circle-outline' : tone === 'success' ? 'checkmark-circle-outline' : 'information-circle-outline';
  const color = tone === 'error' ? colors.danger : colors.text;
  return (
    <View style={[styles.box, tone === 'error' && { borderColor: colors.danger }]}>
      <Ionicons name={icon} size={18} color={color} />
      <ZText variant="caption" style={[styles.text, { color }]}>
        {message}
      </ZText>
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: borderWidth.hairline,
    borderColor: colors.border,
    borderRadius: radius.md,
    padding: spacing.md,
    marginVertical: spacing.md,
  },
  text: { flex: 1, marginLeft: spacing.sm },
});
