// Aviso de versión nueva con el diseño de ZONE: "Actualizar ahora" o "Más tarde".
// Al abrir la app lee web/version.json; si hay una versión más nueva, la ofrece. Si la tuya es demasiado vieja,
// la actualización es obligatoria (sin botón "Más tarde"). Si no hay internet o el archivo falla, no pasa nada.
import { useEffect, useState } from 'react';
import { Linking, Modal, Pressable, StyleSheet, View } from 'react-native';
import Constants from 'expo-constants';
import { ALLOWED_DOWNLOAD_PREFIXES, VERSION_URL } from '@/constants/app';
import { getLanguage, tr } from '@/i18n';
import { colors, fonts, radius, spacing } from '@/theme';
import { evaluateUpdate, parseUpdateInfo, type UpdateInfo } from '@/utils/version';
import { ZText } from './ZText';
import { ZoneLogo } from './ZoneLogo';

type Found = { info: UpdateInfo; mandatory: boolean };

async function check(): Promise<Found | null> {
  const current = Constants.expoConfig?.version;
  if (!current) return null;
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 8000);
  try {
    const res = await fetch(`${VERSION_URL}?t=${Date.now()}`, { signal: ctrl.signal });
    if (!res.ok) return null;
    const info = parseUpdateInfo(await res.json(), getLanguage(), ALLOWED_DOWNLOAD_PREFIXES);
    if (!info) return null;
    const { available, mandatory } = evaluateUpdate(current, info);
    return available ? { info, mandatory } : null;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export function UpdateGate({ enabled }: { enabled: boolean }) {
  const [found, setFound] = useState<Found | null>(null);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    if (!enabled || __DEV__) return; // en desarrollo (Expo Go) no molesta
    let alive = true;
    void check().then((f) => alive && f && setFound(f));
    return () => {
      alive = false;
    };
  }, [enabled]);

  if (!found || dismissed) return null;
  const { info, mandatory } = found;

  return (
    <Modal transparent visible animationType="fade" statusBarTranslucent onRequestClose={() => {
        if (!mandatory) setDismissed(true);
      }}>
      <View style={styles.backdrop}>
        <View style={styles.card}>
          <ZoneLogo size={64} />
          <ZText variant="heading" center style={styles.title}>
            {tr('Hay una versión nueva de ZONE')}
          </ZText>
          <ZText color="textSecondary" center style={styles.version}>
            {tr('Versión {v}', { v: info.latest })}
          </ZText>

          {info.notes.length > 0 && (
            <View style={styles.notes}>
              {info.notes.map((n, i) => (
                <View key={i} style={styles.noteRow}>
                  <View style={styles.dot} />
                  <ZText variant="caption" color="textSecondary" style={styles.noteText}>
                    {n}
                  </ZText>
                </View>
              ))}
            </View>
          )}

          {mandatory && (
            <ZText variant="caption" color="textSecondary" center style={styles.mandatory}>
              {tr('Esta actualización es necesaria para seguir usando ZONE.')}
            </ZText>
          )}

          <Pressable
            style={styles.primary}
            onPress={() => {
              void Linking.openURL(info.apkUrl);
              if (!mandatory) setDismissed(true);
            }}
            accessibilityRole="button"
          >
            <ZText style={styles.primaryText}>{tr('Actualizar ahora')}</ZText>
          </Pressable>
          {!mandatory && (
            <Pressable style={styles.secondary} onPress={() => setDismissed(true)} accessibilityRole="button">
              <ZText style={styles.secondaryText}>{tr('Más tarde')}</ZText>
            </Pressable>
          )}
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.78)', alignItems: 'center', justifyContent: 'center', padding: spacing.xl },
  card: { width: '100%', maxWidth: 360, backgroundColor: colors.surface, borderRadius: 24, borderWidth: 1, borderColor: colors.border, padding: spacing.xl, alignItems: 'center' },
  title: { marginTop: spacing.lg },
  version: { marginTop: 2 },
  notes: { alignSelf: 'stretch', marginTop: spacing.lg, gap: spacing.sm },
  noteRow: { flexDirection: 'row', alignItems: 'flex-start' },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: colors.accent, marginTop: 7, marginRight: spacing.sm },
  noteText: { flex: 1 },
  mandatory: { marginTop: spacing.lg },
  primary: { alignSelf: 'stretch', marginTop: spacing.xl, height: 50, borderRadius: radius.pill, backgroundColor: colors.accent, alignItems: 'center', justifyContent: 'center' },
  primaryText: { color: colors.onAccent, fontFamily: fonts.semibold },
  secondary: { alignSelf: 'stretch', marginTop: spacing.sm, height: 46, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center' },
  secondaryText: { color: colors.textSecondary, fontFamily: fonts.medium },
});
