import { useEffect, useRef } from 'react';
import { Animated, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSettings } from '@/context/SettingsContext';
import { colors } from '@/theme';

/** Corazón grande que aparece sobre una foto al dar doble toque. Cambia `trigger` para lanzarlo. */
export function HeartBurst({ trigger }: { trigger: number }) {
  const { settings } = useSettings();
  const scale = useRef(new Animated.Value(0)).current;
  const opacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (trigger === 0 || settings.reduce_motion) return;
    scale.setValue(0.3);
    opacity.setValue(1);
    Animated.sequence([
      Animated.spring(scale, { toValue: 1, friction: 4, tension: 140, useNativeDriver: true }),
      Animated.delay(250),
      Animated.timing(opacity, { toValue: 0, duration: 250, useNativeDriver: true }),
    ]).start();
  }, [trigger, scale, opacity, settings.reduce_motion]);

  return (
    <Animated.View pointerEvents="none" style={[styles.wrap, { opacity, transform: [{ scale }] }]}>
      <Ionicons name="heart" size={96} color={colors.accent} />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrap: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center' },
});
