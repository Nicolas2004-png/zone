import { Screen, PhasePlaceholder } from '@/components';

export default function CreateScreen() {
  return (
    <Screen>
      <PhasePlaceholder title="Crear publicación" icon="add-circle-outline" phase={7} />
    </Screen>
  );
}
