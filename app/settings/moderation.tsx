// Panel de moderación (solo administradores): reportes pendientes y solicitudes de verificación.
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, FlatList, Linking, RefreshControl, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { Image } from 'expo-image';
import { EmptyState, FormNotice, Header, Screen, SegmentedTabs, ZButton, ZText } from '@/components';
import { ZAlert } from '@/components/ZAlert';
import { VERIFICATION_CATEGORIES } from '@/constants/verification';
import { REPORT_REASONS } from '@/services/reportService';
import { moderationService, type AdminReport, type AdminVerification } from '@/services/moderationService';
import { timeAgo } from '@/utils/format';
import { useT } from '@/i18n/useT';
import { colors, radius, spacing } from '@/theme';

type Tab = 'reports' | 'verifications';
const TYPE_LABEL: Record<string, string> = {
  post: 'Publicación', comment: 'Comentario', message: 'Mensaje', user: 'Usuario', conversation: 'Conversación',
};

export default function ModerationScreen() {
  const t = useT();
  const [allowed, setAllowed] = useState<boolean>();
  const [tab, setTab] = useState<Tab>('reports');
  const [reports, setReports] = useState<AdminReport[]>([]);
  const [verifs, setVerifs] = useState<AdminVerification[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string>();

  const load = useCallback(async () => {
    setError(undefined);
    const [r, v] = await Promise.all([moderationService.reports(), moderationService.verifications()]);
    if (r.ok) setReports(r.data);
    else setError(r.error);
    if (v.ok) setVerifs(v.data);
    setLoading(false);
  }, []);

  useEffect(() => {
    void moderationService.amIAdmin().then((ok) => {
      setAllowed(ok);
      if (ok) void load();
    });
  }, [load]);

  const resolve = (r: AdminReport, action: 'dismiss' | 'remove') => {
    const run = async () => {
      const res = await moderationService.resolve(r.id, action);
      if (!res.ok) return ZAlert.alert(t('No se pudo completar'), res.error);
      setReports((all) => all.filter((x) => x.id !== r.id));
    };
    if (action === 'dismiss') return void run();
    ZAlert.alert(t('¿Eliminar este contenido?'), t('Se borrará para todos y no se puede deshacer.'), [
      { text: t('Cancelar'), style: 'cancel' },
      { text: t('Eliminar'), style: 'destructive', onPress: run },
    ]);
  };

  const review = (v: AdminVerification, approve: boolean) => {
    ZAlert.alert(approve ? t('¿Aprobar y dar la Z azul?') : t('¿Rechazar la solicitud?'), `@${v.username}`, [
      { text: t('Cancelar'), style: 'cancel' },
      {
        text: approve ? t('Aprobar') : t('Rechazar'),
        style: approve ? 'default' : 'destructive',
        onPress: async () => {
          const res = await moderationService.reviewVerification(v.id, approve);
          if (!res.ok) return ZAlert.alert(t('No se pudo completar'), res.error);
          setVerifs((all) => all.filter((x) => x.id !== v.id));
        },
      },
    ]);
  };

  if (allowed === undefined) {
    return (
      <Screen>
        <Header title={t('Moderación')} />
        <ActivityIndicator color={colors.text} style={styles.loader} />
      </Screen>
    );
  }
  if (!allowed) {
    return (
      <Screen>
        <Header title={t('Moderación')} />
        <EmptyState icon="lock-closed-outline" title={t('Sin acceso')} message={t('Este panel es solo para administradores de ZONE.')} />
      </Screen>
    );
  }

  return (
    <Screen padded={false}>
      <View style={styles.pad}>
        <Header title={t('Moderación')} />
      </View>
      <SegmentedTabs
        tabs={[
          { key: 'reports' as Tab, label: `${t('Reportes')} (${reports.length})` },
          { key: 'verifications' as Tab, label: `${t('Verificaciones')} (${verifs.length})` },
        ]}
        active={tab}
        onChange={setTab}
      />
      {!!error && <View style={styles.pad}><FormNotice message={error} /></View>}

      {tab === 'reports' ? (
        <FlatList
          data={reports}
          keyExtractor={(r) => r.id}
          contentContainerStyle={styles.list}
          refreshControl={<RefreshControl refreshing={false} onRefresh={load} tintColor={colors.text} />}
          ListEmptyComponent={loading ? <ActivityIndicator color={colors.text} style={styles.loader} /> : <EmptyState icon="checkmark-done-outline" title={t('Sin reportes pendientes')} message={t('Cuando alguien reporte algo, aparecerá aquí.')} />}
          renderItem={({ item: r }) => (
            <View style={styles.card}>
              <View style={styles.row}>
                <ZText variant="bodyStrong">{t(TYPE_LABEL[r.target_type] ?? 'Contenido')}</ZText>
                <ZText variant="caption" color="textMuted">{timeAgo(r.created_at)}</ZText>
              </View>
              <ZText variant="caption" color="accent" style={styles.reason}>
                {t(REPORT_REASONS.find((x) => x.value === r.reason)?.label ?? r.reason)}
                {r.report_count > 1 ? ` · ${t('{n} reportes', { n: r.report_count })}` : ''}
              </ZText>
              {!!r.reported_username && <ZText variant="caption" color="textSecondary">@{r.reported_username}</ZText>}
              {r.media_type === 'image' && !!r.media_url && <Image source={{ uri: r.media_url }} style={styles.image} contentFit="cover" />}
              {r.media_type === 'video' && <ZText variant="caption" color="textMuted" style={styles.gap}>{t('Contiene un video (ábrelo para verlo).')}</ZText>}
              {!!r.snapshot && <ZText color="textSecondary" style={styles.gap}>“{r.snapshot}”</ZText>}
              {!!r.details && <ZText variant="caption" color="textMuted" style={styles.gap}>{t('Detalle del reporte')}: {r.details}</ZText>}
              {!r.still_exists && <ZText variant="caption" color="textMuted" style={styles.gap}>{t('Este contenido ya no existe.')}</ZText>}
              <View style={styles.actions}>
                {r.target_type === 'post' && r.still_exists && <ZButton title={t('Abrir')} variant="outline" small onPress={() => router.push(`/post/${r.target_id}`)} />}
                {r.target_type === 'user' && !!r.reported_username && <ZButton title={t('Ver perfil')} variant="outline" small onPress={() => router.push(`/user/${r.reported_username}`)} />}
                <ZButton title={t('Descartar')} variant="outline" small onPress={() => resolve(r, 'dismiss')} />
                {['post', 'comment', 'message'].includes(r.target_type) && r.still_exists && (
                  <ZButton title={t('Eliminar')} variant="danger" small onPress={() => resolve(r, 'remove')} />
                )}
              </View>
            </View>
          )}
        />
      ) : (
        <FlatList
          data={verifs}
          keyExtractor={(v) => v.id}
          contentContainerStyle={styles.list}
          refreshControl={<RefreshControl refreshing={false} onRefresh={load} tintColor={colors.text} />}
          ListEmptyComponent={loading ? <ActivityIndicator color={colors.text} style={styles.loader} /> : <EmptyState icon="ribbon-outline" title={t('Sin solicitudes pendientes')} message={t('Las solicitudes de Z azul aparecerán aquí.')} />}
          renderItem={({ item: v }) => (
            <View style={styles.card}>
              <View style={styles.row}>
                <ZText variant="bodyStrong">{v.display_name || v.username}</ZText>
                <ZText variant="caption" color="textMuted">{timeAgo(v.created_at)}</ZText>
              </View>
              <ZText variant="caption" color="accent" style={styles.reason}>
                @{v.username} · {t(VERIFICATION_CATEGORIES.find((c) => c.value === v.category)?.label ?? v.category)}
              </ZText>
              <ZText color="textSecondary" style={styles.gap}>{v.reason}</ZText>
              {v.links.map((l) => (
                <ZText key={l} variant="caption" color="accent" style={styles.link} onPress={() => void Linking.openURL(l)}>
                  {l}
                </ZText>
              ))}
              <View style={styles.actions}>
                <ZButton title={t('Ver perfil')} variant="outline" small onPress={() => router.push(`/user/${v.username}`)} />
                <ZButton title={t('Rechazar')} variant="outline" small onPress={() => review(v, false)} />
                <ZButton title={t('Aprobar')} small onPress={() => review(v, true)} />
              </View>
            </View>
          )}
        />
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  pad: { paddingHorizontal: spacing.lg },
  list: { padding: spacing.lg, gap: spacing.md },
  loader: { marginTop: spacing.xl },
  card: { borderWidth: 1, borderColor: colors.border, borderRadius: radius.lg, padding: spacing.md, backgroundColor: colors.surface },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  reason: { marginTop: 2 },
  gap: { marginTop: spacing.sm },
  link: { marginTop: spacing.xs, textDecorationLine: 'underline' },
  image: { marginTop: spacing.sm, height: 180, borderRadius: radius.md, backgroundColor: colors.surfaceElevated },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginTop: spacing.md },
});
