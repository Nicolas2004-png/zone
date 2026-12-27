// Apariencia: modo (automático, oscuro o claro), color de acento y se ajusta tamaño de texto y animaciones.
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import * as Updates from 'expo-updates';
import { Ionicons } from '@expo/vector-icons';
import { Header, RadioGroup, Screen, SettingsSection, ToggleRow, ZText } from '@/components';
import { useSettings } from '@/context/SettingsContext';
import type { TextSize } from '@/types';
import { ZAlert } from '@/components/ZAlert';
import { colors, loadPaletteKey, loadThemeMode, PALETTES, savePaletteKey, saveThemeMode, spacing, THEME_MODES, type PaletteKey, type ThemeMode } from '@/theme';
import { useT } from '@/i18n/useT';

const SIZES: { value: TextSize; label: string }[] = [
  { value: 'small', label: 'Pequeño' },
  { value: 'normal', label: 'Normal' },
  { value: 'large', label: 'Grande' },
];

export default function AppearanceScreen() {
  const t = useT();
  const { settings: s, update } = useSettings();
  const [palette] = useState<PaletteKey>(() => loadPaletteKey());
  const [mode] = useState<ThemeMode>(() => loadThemeMode());

  const restartPrompt = (title: string) =>
    ZAlert.alert(title, t('Para aplicarlo ZONE se reinicia. ¿Reiniciar ahora?'), [
      { text: t('Más tarde'), style: 'cancel' },
      {
        text: t('Reiniciar ahora'),
        onPress: () => {
          Updates.reloadAsync().catch(() => ZAlert.alert(t('Cierra y abre ZONE'), t('Cierra la app por completo y ábrela de nuevo para ver el cambio.')));
        },
      },
    ]);

  const chooseMode = (key: ThemeMode) => {
    if (key === mode) return;
    saveThemeMode(key);
    restartPrompt(t('Modo guardado'));
  };

  const choose = (key: PaletteKey) => {
    if (key === palette) return;
    savePaletteKey(key);
    ZAlert.alert(t('Color guardado'), t('Para aplicarlo ZONE se reinicia. ¿Reiniciar ahora?'), [
      { text: t('Más tarde'), style: 'cancel' },
      {
        text: t('Reiniciar ahora'),
        onPress: () => {
          Updates.reloadAsync().catch(() => ZAlert.alert(t('Cierra y abre ZONE'), t('Cierra la app por completo y ábrela de nuevo para ver el color nuevo.')));
        },
      },
    ]);
  };
  return (
    <Screen scroll>
      <Header title={t('Apariencia')} />

      <SettingsSection title={t('Modo')}>
        {THEME_MODES.map((m) => (
          <Pressable key={m.key} onPress={() => chooseMode(m.key)} style={styles.theme} accessibilityRole="radio" accessibilityState={{ selected: m.key === mode }}>
            <View style={styles.texts}>
              <ZText>{t(m.label)}</ZText>
              <ZText variant="caption" color="textSecondary">
                {t(m.hint)}
              </ZText>
            </View>
            {m.key === mode && <Ionicons name="checkmark" size={22} color={colors.text} />}
          </Pressable>
        ))}
      </SettingsSection>

      <SettingsSection title={t('Color de acento')}>
        <View style={styles.palette}>
          {PALETTES.map((p) => (
            <Pressable key={p.key} onPress={() => choose(p.key)} style={styles.paletteItem} accessibilityRole="button" accessibilityLabel={t(p.label)}>
              <View style={[styles.swatch, { backgroundColor: p.accent }, p.key === palette && styles.swatchOn]}>
                {p.key === palette && <Ionicons name="checkmark" size={20} color={colors.onAccent} />}
              </View>
              <ZText variant="small" color={p.key === palette ? 'text' : 'textSecondary'} numberOfLines={1}>
                {t(p.label)}
              </ZText>
            </Pressable>
          ))}
        </View>
      </SettingsSection>

      <SettingsSection title={t('Tamaño del texto')}>
        <RadioGroup options={SIZES.map((o) => ({ ...o, label: t(o.label) }))} value={s.text_size} onChange={(v) => update('text_size', v)} />
      </SettingsSection>

      <SettingsSection title={t('Movimiento')}>
        <ToggleRow
          label={t('Reducir animaciones')}
          description={t('Minimiza transiciones y efectos de movimiento.')}
          value={s.reduce_motion}
          onChange={(v) => update('reduce_motion', v)}
        />
      </SettingsSection>
    </Screen>
  );
}

const styles = StyleSheet.create({
  palette: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md, paddingHorizontal: spacing.lg, paddingVertical: spacing.md },
  paletteItem: { width: 68, alignItems: 'center', gap: 6 },
  swatch: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: 'transparent' },
  swatchOn: { borderColor: colors.text },
  theme: { flexDirection: 'row', alignItems: 'center', minHeight: 56, paddingVertical: spacing.sm },
  texts: { flex: 1 },
});
