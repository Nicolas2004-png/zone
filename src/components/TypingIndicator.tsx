import { useEffect, useRef } from 'react';
import { Animated, StyleSheet, View } from 'react-native';
import { useT } from '@/i18n/useT';
import { colors, spacing } from '@/theme';

/** Tres puntos animados: "el otro usuario está escribiendo". */
export function TypingIndicator() {
  const t = useT();
  const dots = [useRef(new Animated.Value(0.3)).current, useRef(new Animated.Value(0.3)).current, useRef(new Animated.Value(0.3)).current];

  useEffect(() => {
    const anims = dots.map((v, i) =>
      Animated.loop(
        Animated.sequence([
          Animated.delay(i * 160),
          Animated.timing(v, { toValue: 1, duration: 320, useNativeDriver: true }),
          Animated.timing(v, { toValue: 0.3, duration: 320, useNativeDriver: true }),
          Animated.delay((2 - i) * 160),
        ]),
      ),
    );
    anims.forEach((a) => a.start());
    return () => anims.forEach((a) => a.stop());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <View style={styles.bubble} accessibilityLabel={t('Escribiendo')}>
      {dots.map((v, i) => (
        <Animated.View key={i} style={[styles.dot, { opacity: v }]} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  bubble: {
    flexDirection: 'row',
    alignSelf: 'flex-start',
    marginLeft: spacing.lg + 36 + spacing.sm,
    marginVertical: 3,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md + 2,
    borderRadius: 20,
    borderBottomLeftRadius: 6,
    backgroundColor: colors.surfaceElevated,
    gap: 5,
  },
  dot: { width: 7, height: 7, borderRadius: 3.5, backgroundColor: colors.text },
});
