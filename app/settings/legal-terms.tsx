import { LegalDocument } from '@/components/LegalDocument';
import { TERMS } from '@/legal/content';

export default function TermsScreen() {
  return <LegalDocument title="Condiciones de uso" sections={TERMS} />;
}
