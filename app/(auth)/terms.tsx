// Condiciones de uso visibles sin iniciar sesión (enlazadas desde la bienvenida).
import { LegalDocument } from '@/components/LegalDocument';
import { TERMS } from '@/legal/content';

export default function PublicTermsScreen() {
  return <LegalDocument title="Condiciones de uso" sections={TERMS} />;
}
