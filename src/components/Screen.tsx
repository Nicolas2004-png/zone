import { ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View, ViewStyle } from 'react-native';
import { SafeAreaView, Edge } from 'react-native-safe-area-context';
import { colors, spacing } from '@/theme';

type Props = {
  children: ReactNode;
  /** Permite desplazar el contenido (formularios largos). */
  scroll?: boolean;
  /** Evita que el teclado tape los campos (formularios). */
  keyboard?: boolean;
  /** Añade márgenes laterales estándar. */
  padded?: boolean;
  edges?: Edge[];
  style?: ViewStyle;
};

/** Contenedor base de todas las pantallas: fondo negro y zonas seguras del celular. */
export function Screen({ children, scroll, keyboard, padded = true, edges = ['top'], style }: Props) {
  const content = padded ? styles.padded : undefined;
  const body = scroll ? (
    <ScrollView
      contentContainerStyle={[styles.grow, content, style]}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
    >
      {children}
    </ScrollView>
  ) : (
    <View style={[styles.flex, content, style]}>{children}</View>
  );

  return (
    <SafeAreaView style={styles.root} edges={edges}>
      {keyboard ? (
        <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          {body}
        </KeyboardAvoidingView>
      ) : (
        body
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  flex: { flex: 1 },
  grow: { flexGrow: 1 },
  padded: { paddingHorizontal: spacing.xl },
});
