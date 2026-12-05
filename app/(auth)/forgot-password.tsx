import { Screen, PhasePlaceholder } from '@/components';

export default function ForgotPasswordScreen() {
  return (
    <Screen>
      <PhasePlaceholder title="Recuperar contraseña" icon="key-outline" phase={5} />
    </Screen>
  );
}
