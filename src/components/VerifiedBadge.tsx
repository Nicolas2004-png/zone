// Insignia de cuenta verificada: la Z de ZONE en azul (en lugar del chulito).
import { StyleProp, Text, TextStyle } from 'react-native';
import { colors, fonts } from '@/theme';
import { useT } from '@/i18n/useT';

export function VerifiedBadge({ size = 14, style }: { size?: number; style?: StyleProp<TextStyle> }) {
  const t = useT();
  return (
    <Text
      accessibilityLabel={t('Cuenta verificada')}
      style={[{ fontFamily: fonts.serifBold, color: colors.verified, fontSize: size + 3, lineHeight: size + 6, includeFontPadding: false }, style]}
    >
      Z
    </Text>
  );
}
