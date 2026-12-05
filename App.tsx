// FASE 2 — Pantalla de prueba del entorno.
// Si ves esto en tu celular con Expo Go, tu entorno funciona.
// En la Fase 3 la reemplazaremos por la navegación real (expo-router).
import { StatusBar } from 'expo-status-bar';
import { StyleSheet, Text, View } from 'react-native';

export default function App() {
  return (
    <View style={styles.container}>
      <Text style={styles.z}>Z</Text>
      <Text style={styles.zone}>Z O N E</Text>
      <Text style={styles.check}>Entorno listo ✓</Text>
      <StatusBar style="light" />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000000',
    alignItems: 'center',
    justifyContent: 'center',
  },
  z: {
    color: '#FFFFFF',
    fontSize: 140,
    fontFamily: 'serif',
    lineHeight: 160,
  },
  zone: {
    color: '#FFFFFF',
    fontSize: 22,
    fontFamily: 'serif',
    letterSpacing: 8,
    marginTop: 4,
  },
  check: {
    color: '#8E8E93',
    fontSize: 14,
    marginTop: 48,
  },
});
