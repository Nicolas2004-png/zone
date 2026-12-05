import { Screen, PhasePlaceholder } from '@/components';

export default function LoginScreen() {
  return (
    <Screen>
      <PhasePlaceholder title="Iniciar sesión" icon="log-in-outline" phase={5} />
    </Screen>
  );
}
