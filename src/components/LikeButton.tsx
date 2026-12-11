import { useEffect, useRef } from 'react';
import { Animated, Easing, Pressable, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSettings } from '@/context/SettingsContext';
import { colors } from '@/theme';

type Props = {
  liked: boolean;
  onPress?: () => void;
  size?: number;
  label?: string;
};

/**
 * Corazón de "me gusta" con animación: al marcarlo rebota y lanza un aro verde;
 * al quitarlo se encoge un instante. Respeta el ajuste "Reducir animaciones".
 */
export function LikeButton({ liked, onPress, size = 24, label }: Props) {
  const { settings } = useSettings();
  const scale = useRef(new Animated.Value(1)).current;
  const ring = useRef(new Animated.Value(0)).current;
  const first = useRef(true);

  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    if (settings.reduce_motion) return;
    if (liked) {
      scale.setValue(0.6);
      ring.setValue(0);
      Animated.parallel([
        Animated.spring(scale, { toValue: 1, friction: 3, tension: 160, useNativeDriver: true }),
        Animated.timing(ring, { toValue: 1, duration: 450, easing: Easing.out(Easing.quad), useNativeDriver: true }),
      ]).start();
    } else {
      Animated.sequence([
        Animated.timing(scale, { toValue: 0.8, duration: 80, useNativeDriver: true }),
        Animated.spring(scale, { toValue: 1, friction: 5, useNativeDriver: true }),
      ]).start();
    }
  }, [liked, scale, ring, settings.reduce_motion]);

  const ringSize = size * 1.6;
  return (
    <Pressable
      onPress={onPress}
      hitSlop={10}
      accessibilityRole="button"
      accessibilityLabel={label ?? (liked ? 'Quitar me gusta' : 'Me gusta')}
      style={styles.btn}
    >
      <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
        <Animated.View
          pointerEvents="none"
          style={[
            styles.ring,
            {
              width: ringSize,
              height: ringSize,
              borderRadius: ringSize / 2,
              opacity: ring.interpolate({ inputRange: [0, 0.2, 1], outputRange: [0, 0.8, 0] }),
              transform: [{ scale: ring.interpolate({ inputRange: [0, 1], outputRange: [0.4, 1.6] }) }],
            },
          ]}
        />
        <Animated.View style={{ transform: [{ scale }] }}>
          <Ionicons name={liked ? 'heart' : 'heart-outline'} size={size} color={liked ? colors.accent : colors.text} />
        </Animated.View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  btn: { padding: 4 },
  ring: { position: 'absolute', borderWidth: 2, borderColor: colors.accent },
});
