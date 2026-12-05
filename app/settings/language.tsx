// Idioma de la app. FASE 11: traducción completa de textos (i18n) según esta preferencia.
import { Header, RadioGroup, Screen, SettingsSection } from '@/components';
import { useSettings } from '@/context/SettingsContext';
import type { AppLanguage } from '@/types';

const LANGS: { value: AppLanguage; label: string; description: string }[] = [
  { value: 'es', label: 'Español', description: 'Spanish' },
  { value: 'en', label: 'English', description: 'Inglés' },
  { value: 'pt', label: 'Português', description: 'Portugués' },
];

export default function LanguageScreen() {
  const { settings, update } = useSettings();
  return (
    <Screen scroll>
      <Header title="Idioma" />
      <SettingsSection>
        <RadioGroup options={LANGS} value={settings.language} onChange={(v) => update('language', v)} />
      </SettingsSection>
    </Screen>
  );
}
