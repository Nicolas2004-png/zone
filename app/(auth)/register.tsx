import { Screen, PhasePlaceholder } from '@/components';

export default function RegisterScreen() {
  return (
    <Screen>
      <PhasePlaceholder title="Crear cuenta" icon="person-add-outline" phase={5} />
    </Screen>
  );
}
