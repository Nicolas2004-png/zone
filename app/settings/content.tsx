// Preferencias de contenido: filtro sensible, reproducción de videos y temas de interés.
import { StyleSheet, View } from 'react-native';
import { Chip, Header, RadioGroup, Screen, SettingsSection, ToggleRow, ZText } from '@/components';
import { TOPICS } from '@/constants/topics';
import { useSettings } from '@/context/SettingsContext';
import type { AutoplayMode } from '@/types';
import { spacing } from '@/theme';
import { useT } from '@/i18n/useT';

const AUTOPLAY: { value: AutoplayMode; label: string }[] = [
  { value: 'always', label: 'Siempre' },
  { value: 'wifi', label: 'Solo con Wi-Fi', },
  { value: 'never', label: 'Nunca' },
];

export default function ContentScreen() {
  const t = useT();
  const { settings: s, update } = useSettings();

  const toggleInterest = (topic: string) =>
    update('interests', s.interests.includes(topic) ? s.interests.filter((i) => i !== topic) : [...s.interests, topic]);

  return (
    <Screen scroll>
      <Header title={t('Contenido')} />

      <SettingsSection title={t('Seguridad')}>
        <ToggleRow
          label={t('Filtrar contenido sensible')}
          description={t('Oculta fotos y videos que puedan resultar ofensivos.')}
          value={s.sensitive_content_filter}
          onChange={(v) => update('sensitive_content_filter', v)}
        />
      </SettingsSection>

      <SettingsSection title={t('Reproducir videos automáticamente')}>
        <RadioGroup options={AUTOPLAY.map((o) => ({ ...o, label: t(o.label) }))} value={s.autoplay_videos} onChange={(v) => update('autoplay_videos', v)} />
      </SettingsSection>

      <SettingsSection title={t('Temas de interés')}>
        <ZText variant="caption" color="textSecondary" style={styles.help}>
          {t('Elige temas para personalizar Explorar y tu feed "Para ti".')}
        </ZText>
        <View style={styles.topics}>
          {TOPICS.map((topic) => (
            <View key={topic} style={styles.topic}>
              <Chip label={t(topic)} selected={s.interests.includes(topic)} onPress={() => toggleInterest(topic)} />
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
