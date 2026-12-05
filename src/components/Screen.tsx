import { ReactNode } from 'react';
import { ScrollView, StyleSheet, View, ViewStyle } from 'react-native';
import { SafeAreaView, Edge } from 'react-native-safe-area-context';
import { colors, spacing } from '@/theme';

type Props = {
  children: ReactNode;
  /** Permite desplazar el contenido (formularios largos). */
  scroll?: boolean;
  /** Añade márgenes laterales estándar. */
  padded?: boolean;
  edges?: Edge[];
  style?: ViewStyle;
};

/** Contenedor base de todas las pantallas: fondo negro y zonas seguras del celular. */
export function Screen({ children, scroll, padded = true, edges = ['top'], style }: Props) {
  const content = padded ? styles.padded : undefined;
  return (
    <SafeAreaView style={styles.root} edges={edges}>
      {scroll ? (
        <ScrollView
          contentContainerStyle={[content, style]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {children}
        </ScrollView>
      ) : (
        <View style={[styles.flex, content, style]}>{children}</View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  flex: { flex: 1 },
  padded: { paddingHorizontal: spacing.xl },
});
