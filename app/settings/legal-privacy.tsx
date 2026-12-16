import { LegalDocument } from '@/components/LegalDocument';
import { PRIVACY } from '@/legal/content';

export default function PrivacyPolicyScreen() {
  return <LegalDocument title="Política de privacidad" sections={PRIVACY} />;
}
