// Insignia de cuenta verificada: un círculo azul con la Z de ZONE adentro (donde otras redes ponen el chulito).
import { StyleProp, Text, View, ViewStyle } from 'react-native';
import { colors, fonts } from '@/theme';
import { useT } from '@/i18n/useT';

export function VerifiedBadge({ size = 14, style }: { size?: number; style?: StyleProp<ViewStyle> }) {
  const t = useT();
  const d = Math.round(size * 1.15);
  return (
    <View
      accessibilityLabel={t('Cuenta verificada')}
      style={[{ width: d, height: d, borderRadius: d / 2, backgroundColor: colors.verified, alignItems: 'center', justifyContent: 'center' }, style]}
    >
      <Text
        allowFontScaling={false}
        style={{ fontFamily: fonts.serifBold, color: '#FFFFFF', fontSize: d * 0.62, lineHeight: d * 0.8, includeFontPadding: false, textAlign: 'center' }}
      >
        Z
      </Text>
    </View>
  );
}
