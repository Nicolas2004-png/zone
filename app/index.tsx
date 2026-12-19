// Pantalla inicial: logotipo ZONE con animación suave.
// Después decide: con sesión → Inicio; sin sesión → Bienvenida.
import { useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { ZoneLogo } from '@/components';
import { useAuth } from '@/context/AuthContext';
import { colors } from '@/theme';
import { startup } from '@/utils/pendingRoute';

export default function SplashRoute() {
  const { session } = useAuth();
  const opacity = useRef(new Animated.Value(0)).current;
  const scale = useRef(new Animated.Value(0.94)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(opacity, { toValue: 1, duration: 700, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
      Animated.timing(scale, { toValue: 1, duration: 900, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
    ]).start();

    const timer = setTimeout(() => {
      router.replace(session ? '/home' : '/welcome');
      // Si se tocó un aviso push durante el arranque, se abre ahora (encima de Inicio).
      const pending = startup.finish();
      if (pending && session) setTimeout(() => router.push(pending as never), 50);
    }, 1400);
    return () => clearTimeout(timer);
  }, [opacity, scale, session]);

  return (
    <View style={styles.container}>
      <Animated.View style={{ opacity, transform: [{ scale }] }}>
        <ZoneLogo size={140} />
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background, alignItems: 'center', justifyContent: 'center' },
});
