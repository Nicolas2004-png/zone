// Preferencias de contenido: filtro sensible, reproducción de videos y temas de interés.
import { StyleSheet, View } from 'react-native';
import { Chip, Header, RadioGroup, Screen, SettingsSection, ToggleRow, ZText } from '@/components';
import { TOPICS } from '@/constants/topics';
import { useSettings } from '@/context/SettingsContext';
import type { AutoplayMode } from '@/types';
import { spacing } from '@/theme';

const AUTOPLAY: { value: AutoplayMode; label: string }[] = [
  { value: 'always', label: 'Siempre' },
  { value: 'wifi', label: 'Solo con Wi-Fi', },
  { value: 'never', label: 'Nunca' },
];

export default function ContentScreen() {
  const { settings: s, update } = useSettings();

  const toggleInterest = (t: string) =>
    update('interests', s.interests.includes(t) ? s.interests.filter((i) => i !== t) : [...s.interests, t]);

  return (
    <Screen scroll>
      <Header title="Contenido" />

      <SettingsSection title="Seguridad">
        <ToggleRow
          label="Filtrar contenido sensible"
          description="Oculta fotos y videos que puedan resultar ofensivos."
          value={s.sensitive_content_filter}
          onChange={(v) => update('sensitive_content_filter', v)}
        />
      </SettingsSection>

      <SettingsSection title="Reproducir videos automáticamente">
        <RadioGroup options={AUTOPLAY} value={s.autoplay_videos} onChange={(v) => update('autoplay_videos', v)} />
      </SettingsSection>

      <SettingsSection title="Temas de interés">
        <ZText variant="caption" color="textSecondary" style={styles.help}>
          Elige temas para personalizar Explorar y tu feed "Para ti".
        </ZText>
        <View style={styles.topics}>
          {TOPICS.map((t) => (
            <View key={t} style={styles.topic}>
              <Chip label={t} selected={s.interests.includes(t)} onPress={() => toggleInterest(t)} />
            </View>
          ))}
        </View>
      </SettingsSection>
    </Screen>
  );
}

const styles = StyleSheet.create({
  help: { marginBottom: spacing.md },
  topics: { flexDirection: 'row', flexWrap: 'wrap', marginBottom: spacing.xxl },
  topic: { marginBottom: spacing.sm },
});
