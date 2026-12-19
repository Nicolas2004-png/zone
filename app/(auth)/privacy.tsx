// Política de privacidad visible sin iniciar sesión (enlazada desde la bienvenida).
import { LegalDocument } from '@/components/LegalDocument';
import { PRIVACY } from '@/legal/content';

export default function PublicPrivacyScreen() {
  return <LegalDocument title="Política de privacidad" sections={PRIVACY} />;
}
