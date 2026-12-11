import { Pressable, StyleSheet, View } from 'react-native';
import { colors, fonts, spacing } from '@/theme';
import { ZText } from './ZText';

type Props<T extends string> = {
  tabs: { key: T; label: string }[];
  active: T;
  onChange: (key: T) => void;
};

/** Pestañas con subrayado verde (Para ti · Siguiendo · Tendencias / Publicaciones · Fotos…). */
export function SegmentedTabs<T extends string>({ tabs, active, onChange }: Props<T>) {
  return (
    <View style={styles.row}>
      {tabs.map((t) => {
        const selected = t.key === active;
        return (
          <Pressable
            key={t.key}
            onPress={() => onChange(t.key)}
            style={styles.tab}
            accessibilityRole="tab"
            accessibilityState={{ selected }}
          >
            <ZText
              variant="body"
              numberOfLines={1}
              color={selected ? 'text' : 'textSecondary'}
              style={selected && { fontFamily: fonts.semibold }}
            >
              {t.label}
            </ZText>
            <View style={[styles.indicator, selected && styles.indicatorActive]} />
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.divider },
  tab: { flexGrow: 1, flexBasis: 'auto', alignItems: 'center', paddingTop: spacing.md, paddingHorizontal: spacing.sm },
  indicator: { height: 3, width: '80%', marginTop: spacing.md, borderRadius: 1, backgroundColor: 'transparent' },
  indicatorActive: { backgroundColor: colors.accent },
});
