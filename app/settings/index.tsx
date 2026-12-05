import { Pressable, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { PhasePlaceholder, Screen, ZText } from '@/components';
import { colors, spacing } from '@/theme';

export default function SettingsScreen() {
  return (
    <Screen>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} hitSlop={10} accessibilityLabel="Volver">
          <Ionicons name="chevron-back" size={26} color={colors.text} />
        </Pressable>
        <ZText variant="heading">Configuración</ZText>
        <View style={styles.spacer} />
      </View>
      <PhasePlaceholder title="Configuración" icon="settings-outline" phase={11} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingTop: spacing.md },
  spacer: { width: 26 },
});
