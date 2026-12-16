import { Text, TextProps } from 'react-native';
import { colors, ColorName, typography, TypographyVariant } from '@/theme';
import { scaleText } from '@/theme/textScale';
import { useSettings } from '@/context/SettingsContext';

type Props = TextProps & {
  variant?: TypographyVariant;
  color?: ColorName;
  center?: boolean;
};

/** Texto con la tipografía oficial de ZONE. Úsalo en lugar de <Text>. */
export function ZText({ variant = 'body', color = 'text', center, style, ...rest }: Props) {
  useSettings(); // se vuelve a pintar al cambiar el tamaño del texto
  return (
    <Text
      style={scaleText([typography[variant], { color: colors[color] }, center && { textAlign: 'center' }, style])}
      {...rest}
    />
  );
}
