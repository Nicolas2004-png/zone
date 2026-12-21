// Pequeñas animaciones para pantallas de entrada (bienvenida, inicio de sesión). Respetan "reducir movimiento".
import { ReactNode, useEffect, useRef, useState } from 'react';
import { Animated, Easing, StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import { useSettings } from '@/context/SettingsContext';
import { colors } from '@/theme';
import { ZText } from './ZText';

/** Aparece subiendo suavemente. `delay` en milisegundos para escalonar varios elementos. */
export function FadeIn({
  children, delay = 0, distance = 16, style,
}: { children: ReactNode; delay?: number; distance?: number; style?: StyleProp<ViewStyle> }) {
  const { settings } = useSettings();
  const v = useRef(new Animated.Value(settings.reduce_motion ? 1 : 0)).current;
  useEffect(() => {
    if (settings.reduce_motion) return;
    Animated.timing(v, { toValue: 1, duration: 520, delay, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
  }, [v, delay, settings.reduce_motion]);
  return (
    <Animated.View
      style={[style, { opacity: v, transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [distance, 0] }) }] }]}
    >
      {children}
    </Animated.View>
  );
}

/** Entra con un rebote (para el logo). */
export function PopIn({ children, delay = 0, style }: { children: ReactNode; delay?: number; style?: StyleProp<ViewStyle> }) {
  const { settings } = useSettings();
  const v = useRef(new Animated.Value(settings.reduce_motion ? 1 : 0)).current;
  useEffect(() => {
    if (settings.reduce_motion) return;
    Animated.spring(v, { toValue: 1, delay, friction: 5, tension: 70, useNativeDriver: true }).start();
  }, [v, delay, settings.reduce_motion]);
  return (
    <Animated.View style={[style, { opacity: v.interpolate({ inputRange: [0, 0.6, 1], outputRange: [0, 1, 1] }), transform: [{ scale: v.interpolate({ inputRange: [0, 1], outputRange: [0.55, 1] }) }] }]}>
      {children}
    </Animated.View>
  );
}

/** Círculo de luz que "respira" detrás del logo. */
export function Glow({ size = 260, color = colors.accent }: { size?: number; color?: string }) {
  const { settings } = useSettings();
  const p = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (settings.reduce_motion) return;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(p, { toValue: 1, duration: 2200, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
        Animated.timing(p, { toValue: 0, duration: 2200, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [p, settings.reduce_motion]);
  return (
    <Animated.View
      pointerEvents="none"
      style={{
        position: 'absolute', top: -20, width: size, height: size, borderRadius: size / 2, backgroundColor: color,
        opacity: p.interpolate({ inputRange: [0, 1], outputRange: [0.05, 0.14] }),
        transform: [{ scale: p.interpolate({ inputRange: [0, 1], outputRange: [0.9, 1.12] }) }],
      }}
    />
  );
}

/** Puntitos de colores que saltan en onda. */
export function WaveDots({ colorsList }: { colorsList: string[] }) {
  const { settings } = useSettings();
  const vals = useRef(colorsList.map(() => new Animated.Value(0))).current;
  useEffect(() => {
    if (settings.reduce_motion) return;
    const loops = vals.map((v, i) =>
      Animated.loop(
        Animated.sequence([
          Animated.delay(i * 140),
          Animated.timing(v, { toValue: 1, duration: 360, easing: Easing.out(Easing.quad), useNativeDriver: true }),
          Animated.timing(v, { toValue: 0, duration: 360, easing: Easing.in(Easing.quad), useNativeDriver: true }),
          Animated.delay((colorsList.length - i) * 140 + 700),
        ]),
      ),
    );
    loops.forEach((l) => l.start());
    return () => loops.forEach((l) => l.stop());
  }, [vals, colorsList.length, settings.reduce_motion]);
  return (
    <View style={styles.dots}>
      {colorsList.map((c, i) => (
        <Animated.View
          key={c + i}
          style={[styles.dot, { backgroundColor: c, transform: [{ translateY: vals[i].interpolate({ inputRange: [0, 1], outputRange: [0, -7] }) }] }]}
        />
      ))}
    </View>
  );
}

/** Palabra que cambia cada par de segundos con un fundido. */
export function RotatingWord({ words }: { words: string[] }) {
  const { settings } = useSettings();
  const [i, setI] = useState(0);
  const o = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    if (settings.reduce_motion || words.length < 2) return;
    const id = setInterval(() => {
      Animated.timing(o, { toValue: 0, duration: 220, useNativeDriver: true }).start(() => {
        setI((n) => (n + 1) % words.length);
        Animated.timing(o, { toValue: 1, duration: 260, useNativeDriver: true }).start();
      });
    }, 2000);
    return () => clearInterval(id);
  }, [o, words.length, settings.reduce_motion]);
  return (
    <Animated.View style={{ opacity: o }}>
      <ZText variant="title" color="accent" center>
        {words[i]}
      </ZText>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  dots: { flexDirection: 'row', gap: 8, marginTop: 18, height: 20, alignItems: 'flex-end' },
  dot: { width: 8, height: 8, borderRadius: 4 },
});
