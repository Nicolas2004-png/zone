// Idioma de la app: español, inglés o portugués. Toda la app se traduce al cambiarlo.
import { Header, RadioGroup, Screen, SettingsSection } from '@/components';
import { useSettings } from '@/context/SettingsContext';
import { useT } from '@/i18n/useT';
import type { AppLanguage } from '@/types';

const LANGS: { value: AppLanguage; label: string; description: string }[] = [
  { value: 'es', label: 'Español', description: 'Spanish · Espanhol' },
  { value: 'en', label: 'English', description: 'Inglés · Inglês' },
  { value: 'pt', label: 'Português', description: 'Portugués · Portuguese' },
];

export default function LanguageScreen() {
  const { settings, update } = useSettings();
  const t = useT();
  return (
    <Screen scroll>
      <Header title={t('Idioma')} />
      <SettingsSection>
        <RadioGroup options={LANGS} value={settings.language} onChange={(v) => update('language', v)} />
      </SettingsSection>
    </Screen>
  );
}
