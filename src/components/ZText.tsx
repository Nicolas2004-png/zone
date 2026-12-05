import { Text, TextProps } from 'react-native';
import { colors, ColorName, typography, TypographyVariant } from '@/theme';

type Props = TextProps & {
  variant?: TypographyVariant;
  color?: ColorName;
  center?: boolean;
};

/** Texto con la tipografía oficial de ZONE. Úsalo en lugar de <Text>. */
export function ZText({ variant = 'body', color = 'text', center, style, ...rest }: Props) {
  return (
    <Text
      style={[typography[variant], { color: colors[color] }, center && { textAlign: 'center' }, style]}
      {...rest}
    />
  );
}
