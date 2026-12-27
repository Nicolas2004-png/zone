import React, { useRef, useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';
import { colors, fonts, radius } from '@/theme';
import { ZText } from './ZText';

type Props = {
  value: string;
  onChange: (v: string) => void;
  onSubmit?: () => void;
  /** Cantidad de casillas (6 por defecto; pasa a 8 si se escriben más de 6 dígitos). */
  length?: number;
};

/** Código de verificación en casillas separadas (un solo campo oculto recibe lo que se escribe o se pega). */
export function CodeBoxes({ value, onChange, onSubmit, length = 6 }: Props) {
  const ref = useRef<React.ElementRef<typeof TextInput>>(null);
  const [focused, setFocused] = useState(false);
  const n = value.length > length ? 8 : length;
  return (
    <Pressable onPress={() => ref.current?.focus()} style={styles.row} accessibilityLabel="Código">
      {Array.from({ length: n }).map((_, i) => (
        <View key={i} style={[styles.box, focused && i === Math.min(value.length, n - 1) && styles.boxOn, !!value[i] && styles.boxFilled]}>
          <ZText variant="title">{value[i] ?? ''}</ZText>
        </View>
      ))}
      <TextInput
        ref={ref}
        value={value}
        onChangeText={(v) => onChange(v.replace(/\D/g, '').slice(0, 8))}
        keyboardType="number-pad"
        textContentType="oneTimeCode"
        autoComplete="one-time-code"
        maxLength={8}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        onSubmitEditing={onSubmit}
        caretHidden
        style={styles.hidden}
      />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', justifyContent: 'center', gap: 8, marginVertical: 8 },
  box: {
    flex: 1,
    maxWidth: 50,
    height: 58,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderColor: 'transparent',
    alignItems: 'center',
    justifyContent: 'center',
  },
  boxOn: { borderColor: colors.accent },
  boxFilled: { backgroundColor: colors.surfaceElevated },
  hidden: { position: 'absolute', opacity: 0, width: 1, height: 1, fontFamily: fonts.regular },
});
