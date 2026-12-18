// Avisos de actualización con el diseño de ZONE. Hay dos tipos:
//  1) Actualización por aire (EAS Update): cambios de pantallas y lógica que descarga la app sola.
//     Cuando está lista sale "Actualización lista · Reiniciar ahora / Más tarde".
//  2) Versión nueva del APK (web/version.json): para cambios que sí necesitan instalar un APK nuevo.
//     "Actualizar ahora" abre la descarga. Si tu versión es demasiado vieja, es obligatoria.
// Si no hay internet o algo falla, no pasa nada. En desarrollo (Expo Go) no se muestra.
import { useEffect, useRef, useState } from 'react';
import { AppState, Linking, Modal, Pressable, StyleSheet, View } from 'react-native';
import Constants from 'expo-constants';
import * as Updates from 'expo-updates';
import { ALLOWED_DOWNLOAD_PREFIXES, VERSION_URL } from '@/constants/app';
import { getLanguage, tr } from '@/i18n';
import { colors, fonts, radius, spacing } from '@/theme';
import { evaluateUpdate, parseUpdateInfo, type UpdateInfo } from '@/utils/version';
import { ZText } from './ZText';
import { ZoneLogo } from './ZoneLogo';

type Found = { info: UpdateInfo; mandatory: boolean };

async function checkApk(): Promise<Found | null> {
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

const RECHECK_MS = 10 * 60 * 1000; // al volver a la app, busca de nuevo como máximo cada 10 minutos

export function UpdateGate({ enabled }: { enabled: boolean }) {
  const [apk, setApk] = useState<Found | null>(null);
  const [apkDismissed, setApkDismissed] = useState(false);
  const [otaDismissed, setOtaDismissed] = useState(false);
  const { isUpdatePending } = Updates.useUpdates();
  const lastCheck = useRef(0);

  // Actualización por aire: buscar y descargar al abrir y al volver a la app.
  useEffect(() => {
    if (!enabled || __DEV__ || !Updates.isEnabled) return;
    const run = async () => {
      lastCheck.current = Date.now();
      try {
        const r = await Updates.checkForUpdateAsync();
        if (r.isAvailable) {
          await Updates.fetchUpdateAsync();
          setOtaDismissed(false);
        }
      } catch {
        /* sin internet o servidor ocupado: se intenta en la próxima ocasión */
      }
    };
    void run();
    const sub = AppState.addEventListener('change', (s) => {
      if (s === 'active' && Date.now() - lastCheck.current > RECHECK_MS) void run();
    });
    return () => sub.remove();
  }, [enabled]);

  // Versión nueva del APK.
  useEffect(() => {
    if (!enabled || __DEV__) return;
    let alive = true;
    void checkApk().then((f) => alive && f && setApk(f));
    return () => {
      alive = false;
    };
  }, [enabled]);

  if (isUpdatePending && !otaDismissed) {
    return (
      <Notice
        title={tr('Actualización lista')}
        text={tr('Descargamos mejoras y correcciones. Reinicia ZONE para aplicarlas.')}
        primary={tr('Reiniciar ahora')}
        onPrimary={() => void Updates.reloadAsync()}
        later={tr('Más tarde')}
        onLater={() => setOtaDismissed(true)}
      />
    );
  }

  if (apk && !apkDismissed) {
    const { info, mandatory } = apk;
    return (
      <Notice
        title={tr('Hay una versión nueva de ZONE')}
        subtitle={tr('Versión {v}', { v: info.latest })}
        notes={info.notes}
        text={mandatory ? tr('Esta actualización es necesaria para seguir usando ZONE.') : undefined}
        primary={tr('Actualizar ahora')}
        onPrimary={() => {
          void Linking.openURL(info.apkUrl);
          if (!mandatory) setApkDismissed(true);
        }}
        later={mandatory ? undefined : tr('Más tarde')}
        onLater={() => setApkDismissed(true)}
      />
    );
  }
  return null;
}

type NoticeProps = {
  title: string;
  subtitle?: string;
  text?: string;
  notes?: string[];
  primary: string;
  onPrimary: () => void;
  later?: string; // sin texto = obligatoria (no hay "Más tarde")
  onLater: () => void;
};

function Notice({ title, subtitle, text, notes = [], primary, onPrimary, later, onLater }: NoticeProps) {
  return (
    <Modal transparent visible animationType="fade" statusBarTranslucent onRequestClose={() => {
        if (later) onLater();
      }}>
      <View style={styles.backdrop}>
        <View style={styles.card}>
          <ZoneLogo size={64} />
          <ZText variant="heading" center style={styles.title}>
            {title}
          </ZText>
          {!!subtitle && (
            <ZText color="textSecondary" center style={styles.version}>
              {subtitle}
            </ZText>
          )}
          {notes.length > 0 && (
            <View style={styles.notes}>
              {notes.map((n, i) => (
                <View key={i} style={styles.noteRow}>
                  <View style={styles.dot} />
                  <ZText variant="caption" color="textSecondary" style={styles.noteText}>
                    {n}
                  </ZText>
                </View>
              ))}
            </View>
          )}
          {!!text && (
            <ZText variant="caption" color="textSecondary" center style={styles.text}>
              {text}
            </ZText>
          )}
          <Pressable style={styles.primary} onPress={onPrimary} accessibilityRole="button">
            <ZText style={styles.primaryText}>{primary}</ZText>
          </Pressable>
          {!!later && (
            <Pressable style={styles.secondary} onPress={onLater} accessibilityRole="button">
              <ZText style={styles.secondaryText}>{later}</ZText>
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
  text: { marginTop: spacing.lg },
  primary: { alignSelf: 'stretch', marginTop: spacing.xl, height: 50, borderRadius: radius.pill, backgroundColor: colors.accent, alignItems: 'center', justifyContent: 'center' },
  primaryText: { color: colors.onAccent, fontFamily: fonts.semibold },
  secondary: { alignSelf: 'stretch', marginTop: spacing.sm, height: 46, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center' },
  secondaryText: { color: colors.textSecondary, fontFamily: fonts.medium },
});
