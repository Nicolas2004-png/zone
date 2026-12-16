import { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useT } from '@/i18n/useT';
import { colors, spacing } from '@/theme';
import { ZText } from './ZText';

type Props = {
  title?: string;
  /** Muestra la flecha para volver (por defecto sí). */
  back?: boolean;
  onBack?: () => void;
  right?: ReactNode;
};

/** Cabecera estándar: flecha atrás · título serif centrado · acción opcional a la derecha. */
export function Header({ title, back = true, onBack, right }: Props) {
  const t = useT();
  return (
    <View style={styles.container}>
      <View style={styles.side}>
        {back && (
          <Pressable
            onPress={onBack ?? (() => (router.canGoBack() ? router.back() : router.replace('/welcome')))}
            hitSlop={12}
            accessibilityLabel={t('Volver')}
          >
            <Ionicons name="chevron-back" size={26} color={colors.text} />
          </Pressable>
        )}
      </View>
      {!!title && (
        <ZText variant="heading" numberOfLines={1} style={styles.title}>
          {title}
        </ZText>
      )}
      <View style={[styles.side, styles.right]}>{right}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flexDirection: 'row', alignItems: 'center', height: 52, marginTop: spacing.xs },
  side: { width: 40 },
  right: { alignItems: 'flex-end' },
  title: { flex: 1, textAlign: 'center' },
});
