import { Screen, PhasePlaceholder } from '@/components';

export default function VerifyEmailScreen() {
  return (
    <Screen>
      <PhasePlaceholder title="Verifica tu correo" icon="mail-outline" phase={5} />
    </Screen>
  );
}
