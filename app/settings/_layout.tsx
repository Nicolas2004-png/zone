import { Stack } from 'expo-router';
import { useSettings } from '@/context/SettingsContext';
import { colors } from '@/theme';

export default function SettingsLayout() {
  const { settings } = useSettings();
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: colors.background },
        animation: settings.reduce_motion ? 'none' : 'slide_from_right',
      }}
    />
  );
}
