import { StyleSheet, Text, View } from 'react-native';
import { colors, fonts } from '@/theme';

type Props = {
  /** Tamaño de la letra Z. La palabra ZONE se escala proporcionalmente. */
  size?: number;
  /** true = solo la palabra ZONE (para cabeceras), sin la Z grande. */
  wordmarkOnly?: boolean;
};

/** Logotipo oficial: Z grande en verde eléctrico y, debajo, Z O N E espaciado en blanco. */
export function ZoneLogo({ size = 120, wordmarkOnly = false }: Props) {
  if (wordmarkOnly) {
    return <Text style={[styles.wordmark, { fontSize: size }]}>ZONE</Text>;
  }
  return (
    <View style={styles.container}>
      <Text style={[styles.z, { fontSize: size, lineHeight: size * 1.15 }]}>Z</Text>
      <Text style={[styles.zone, { fontSize: size * 0.16, letterSpacing: size * 0.09 }]}>ZONE</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { alignItems: 'center' },
  z: { fontFamily: fonts.serifBold, color: colors.accent },
  zone: { fontFamily: fonts.serifBold, color: colors.text, marginTop: 2 },
  wordmark: { fontFamily: fonts.serifBold, color: colors.text, letterSpacing: -0.5 },
});
