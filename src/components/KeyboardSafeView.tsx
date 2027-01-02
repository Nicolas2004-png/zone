// Sube su contenido lo justo para que el teclado nunca tape lo que escribes (como en WhatsApp).
// Mide dónde termina este contenedor en la pantalla y dónde empieza el teclado, así no depende de márgenes
// ni de barras del celular (KeyboardAvoidingView se equivoca cuando hay encabezado o zonas seguras).
import type React from 'react';
import { ReactNode, useCallback, useEffect, useRef, useState } from 'react';
import { Keyboard, Platform, StyleProp, View, ViewStyle } from 'react-native';

type Props = { children: ReactNode; style?: StyleProp<ViewStyle> };

export function KeyboardSafeView({ children, style }: Props) {
  const ref = useRef<React.ElementRef<typeof View>>(null);
  const bottom = useRef(0); // dónde termina este contenedor (coordenadas de la ventana)
  const kbTop = useRef<number | null>(null); // dónde empieza el teclado
  const [pad, setPad] = useState(0);

  const recompute = useCallback(() => {
    setPad(kbTop.current == null ? 0 : Math.max(0, Math.round(bottom.current - kbTop.current)));
  }, []);

  const measure = useCallback(() => {
    ref.current?.measureInWindow((_x, y, _w, h) => {
      bottom.current = y + h;
      recompute();
    });
  }, [recompute]);

  useEffect(() => {
    const show = Keyboard.addListener(Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow', (e) => {
      kbTop.current = e.endCoordinates.screenY;
      measure();
      // por si la ventana termina de ajustarse un instante después
      setTimeout(measure, 120);
    });
    const hide = Keyboard.addListener(Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide', () => {
      kbTop.current = null;
      setPad(0);
    });
    return () => {
      show.remove();
      hide.remove();
    };
  }, [measure]);

  return (
    <View ref={ref} collapsable={false} style={[{ flex: 1 }, style, { paddingBottom: pad }]} onLayout={measure}>
      {children}
    </View>
  );
}
