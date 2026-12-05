import { StyleSheet, View } from 'react-native';
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '@/theme';

type Props = {
  uri?: string | null;
  size?: number;
  /** Punto verde de "en línea". */
  online?: boolean;
  /** Borde blanco fino (perfil). */
  bordered?: boolean;
};

/** Foto de perfil circular. Sin foto muestra la silueta gris del diseño. */
export function Avatar({ uri, size = 40, online, bordered }: Props) {
  const dot = Math.max(10, size * 0.26);
  return (
    <View style={{ width: size, height: size }}>
      <View
        style={[
          styles.circle,
          { width: size, height: size, borderRadius: size / 2 },
          bordered && styles.bordered,
        ]}
      >
        {uri ? (
          <Image source={{ uri }} style={StyleSheet.absoluteFill} contentFit="cover" transition={200} />
        ) : (
          <Ionicons name="person" size={size * 0.6} color={colors.textSecondary} style={{ marginTop: size * 0.12 }} />
        )}
      </View>
      {online && (
        <View
          style={[
            styles.dot,
            { width: dot, height: dot, borderRadius: dot / 2, borderWidth: Math.max(2, size * 0.04) },
          ]}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  circle: {
    backgroundColor: colors.surfaceElevated,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  bordered: { borderWidth: 1.5, borderColor: colors.borderStrong },
  dot: {
    position: 'absolute',
    right: 0,
    bottom: 0,
    backgroundColor: colors.online,
    borderColor: colors.background,
  },
});
