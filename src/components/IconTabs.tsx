import { Pressable, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing } from '@/theme';
import { ZText } from './ZText';

type Props<T extends string> = {
  tabs: { key: T; label: string; icon: keyof typeof Ionicons.glyphMap }[];
  active: T;
  onChange: (key: T) => void;
};

/** Pestañas con icono y texto, subrayado verde en la activa (perfil). */
export function IconTabs<T extends string>({ tabs, active, onChange }: Props<T>) {
  return (
    <View style={styles.row}>
      {tabs.map((t) => {
        const on = t.key === active;
        return (
          <Pressable
            key={t.key}
            onPress={() => onChange(t.key)}
            style={styles.tab}
            accessibilityRole="tab"
            accessibilityState={{ selected: on }}
          >
            <Ionicons name={t.icon} size={24} color={on ? colors.text : colors.textMuted} />
            <ZText variant="caption" color={on ? 'text' : 'textMuted'} numberOfLines={1} style={styles.label}>
              {t.label}
            </ZText>
            <View style={[styles.bar, on && styles.barOn]} />
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', paddingHorizontal: spacing.sm },
  tab: { flex: 1, alignItems: 'center', paddingTop: spacing.md },
  label: { marginTop: 2 },
  bar: { height: 3, width: '70%', marginTop: spacing.sm, borderRadius: 2, backgroundColor: 'transparent' },
  barOn: { backgroundColor: colors.accent },
});
