import { Pressable, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { PhasePlaceholder, Screen, ZoneLogo } from '@/components';
import { colors, spacing } from '@/theme';

export default function ProfileScreen() {
  return (
    <Screen>
      <View style={styles.header}>
        <ZoneLogo wordmarkOnly size={32} />
        <Pressable onPress={() => router.push('/settings')} hitSlop={10} accessibilityLabel="Configuración">
          <Ionicons name="settings-outline" size={24} color={colors.text} />
        </Pressable>
      </View>
      <PhasePlaceholder title="Perfil" icon="person-outline" phase={8} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: spacing.md,
  },
});
