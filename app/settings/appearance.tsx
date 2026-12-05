// Apariencia: ZONE es siempre negro y blanco; aquí se ajusta tamaño de texto y animaciones.
import { StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Header, RadioGroup, Screen, SettingsSection, ToggleRow, ZText } from '@/components';
import { useSettings } from '@/context/SettingsContext';
import type { TextSize } from '@/types';
import { colors, spacing } from '@/theme';

const SIZES: { value: TextSize; label: string }[] = [
  { value: 'small', label: 'Pequeño' },
  { value: 'normal', label: 'Normal' },
  { value: 'large', label: 'Grande' },
];

export default function AppearanceScreen() {
  const { settings: s, update } = useSettings();
  return (
    <Screen scroll>
      <Header title="Apariencia" />

      <SettingsSection title="Tema">
        <View style={styles.theme}>
          <View style={styles.texts}>
            <ZText>Oscuro ZONE</ZText>
            <ZText variant="caption" color="textSecondary">
              Negro y blanco, la identidad oficial de ZONE.
            </ZText>
          </View>
          <Ionicons name="checkmark" size={22} color={colors.text} />
        </View>
      </SettingsSection>

      <SettingsSection title="Tamaño del texto">
        <RadioGroup options={SIZES} value={s.text_size} onChange={(v) => update('text_size', v)} />
      </SettingsSection>

      <SettingsSection title="Movimiento">
        <ToggleRow
          label="Reducir animaciones"
          description="Minimiza transiciones y efectos de movimiento."
          value={s.reduce_motion}
          onChange={(v) => update('reduce_motion', v)}
        />
      </SettingsSection>
    </Screen>
  );
}

const styles = StyleSheet.create({
  theme: { flexDirection: 'row', alignItems: 'center', minHeight: 56, paddingVertical: spacing.sm },
  texts: { flex: 1 },
});
