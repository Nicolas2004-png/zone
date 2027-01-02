// Panel de moderación (solo administradores): reportes pendientes y solicitudes de verificación.
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, FlatList, Linking, Pressable, RefreshControl, StyleSheet, Switch, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import { Image } from 'expo-image';
import { EmptyState, FormNotice, Header, Screen, SegmentedTabs, ZButton, ZText } from '@/components';
import { ZAlert } from '@/components/ZAlert';
import { VERIFICATION_CATEGORIES } from '@/constants/verification';
import { COMFORT_CATEGORIES } from '@/constants/comfort';
import { challengeService, type AdminChallenge } from '@/services/challengeService';
import { isActive } from '@/utils/challenge';
import { REPORT_REASONS } from '@/services/reportService';
import { moderationService, type AdminFeedback, type AdminUsage, type AdminReport, type AdminVerification } from '@/services/moderationService';
import { timeAgo } from '@/utils/format';
import { useT } from '@/i18n/useT';
import { colors, fonts, radius, spacing } from '@/theme';

type Tab = 'reports' | 'verifications' | 'challenges' | 'feedback' | 'usage';

// Límites del plan gratuito de Supabase (pueden cambiar: revísalos en su panel).
const DB_LIMIT = 500 * 1024 * 1024;
const STORAGE_LIMIT = 1024 * 1024 * 1024;
const mb = (b: number) => (b >= 1024 * 1024 * 1024 ? `${(b / 1024 / 1024 / 1024).toFixed(2)} GB` : `${(b / 1024 / 1024).toFixed(1)} MB`);
const TYPE_LABEL: Record<string, string> = {
  post: 'Publicación', comment: 'Comentario', message: 'Mensaje', user: 'Usuario', conversation: 'Conversación',
};

export default function ModerationScreen() {
  const t = useT();
  const [allowed, setAllowed] = useState<boolean>();
  const [tab, setTab] = useState<Tab>('reports');
  const [reports, setReports] = useState<AdminReport[]>([]);
  const [verifs, setVerifs] = useState<AdminVerification[]>([]);
  const [notes, setNotes] = useState<AdminFeedback[]>([]);
  const [usage, setUsage] = useState<AdminUsage>();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string>();
  const [challenges, setChallenges] = useState<AdminChallenge[]>([]);
  const [cTitle, setCTitle] = useState('');
  const [cDesc, setCDesc] = useState('');
  const [cCat, setCCat] = useState<string | null>(null);
  const [cDays, setCDays] = useState(7);
  const [cNotify, setCNotify] = useState(true);
  const [cBusy, setCBusy] = useState(false);

  const load = useCallback(async () => {
    setError(undefined);
    const [r, v, c, f] = await Promise.all([moderationService.reports(), moderationService.verifications(), challengeService.adminList(), moderationService.feedback()]);
    if (f.ok) setNotes(f.data);
    void moderationService.usage().then((u) => u.ok && setUsage(u.data));
    if (c.ok) setChallenges(c.data);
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

  const createChallenge = async () => {
    setCBusy(true);
    const r = await challengeService.create(cTitle, cDesc, cCat, cDays, cNotify);
    setCBusy(false);
    if (!r.ok) return ZAlert.alert(t('No se pudo crear'), r.error);
    setCTitle('');
    setCDesc('');
    void load();
    ZAlert.alert(t('Reto creado'), cNotify ? t('Se avisó a todos los celulares.') : undefined);
  };

  const endChallenge = (c: AdminChallenge) =>
    ZAlert.alert(t('¿Terminar este reto?'), c.title, [
      { text: t('Cancelar'), style: 'cancel' },
      {
        text: t('Terminar'),
        style: 'destructive',
        onPress: async () => {
          const r = await challengeService.end(c.id);
          if (!r.ok) return ZAlert.alert(t('No se pudo completar'), r.error);
          void load();
        },
      },
    ]);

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
          { key: 'feedback' as Tab, label: `${t('Comentarios')} (${notes.length})` },
          { key: 'challenges' as Tab, label: t('Retos') },
          { key: 'usage' as Tab, label: t('Uso') },
        ]}
        active={tab}
        onChange={setTab}
      />
      {!!error && <View style={styles.pad}><FormNotice message={error} /></View>}

      {tab === 'challenges' ? (
        <FlatList
          data={challenges}
          keyExtractor={(c) => c.id}
          contentContainerStyle={styles.list}
          ListHeaderComponent={
            <View style={styles.card}>
              <ZText variant="bodyStrong">{t('Nuevo reto')}</ZText>
              <TextInput value={cTitle} onChangeText={setCTitle} maxLength={60} placeholder={t('Título (ej. Dibujo de la semana)')} placeholderTextColor={colors.textMuted} style={styles.input} />
              <TextInput value={cDesc} onChangeText={setCDesc} maxLength={300} multiline placeholder={t('De qué trata (opcional)')} placeholderTextColor={colors.textMuted} style={[styles.input, styles.multi]} />
              <View style={styles.actions}>
                {[{ value: null as string | null, label: 'Cualquiera' }, ...COMFORT_CATEGORIES.map((c) => ({ value: c.value as string | null, label: c.label }))].map((c) => (
                  <Pressable key={String(c.value)} onPress={() => setCCat(c.value)} style={[styles.chip, cCat === c.value && styles.chipOn]} accessibilityRole="button">
                    <ZText variant="caption" style={{ color: cCat === c.value ? colors.onAccent : colors.text }}>{t(c.label)}</ZText>
                  </Pressable>
                ))}
              </View>
              <View style={styles.row}>
                <ZText>{t('Duración')}: {cDays} {t('días')}</ZText>
                <View style={styles.actions}>
                  <ZButton title="−" variant="outline" small onPress={() => setCDays((d) => Math.max(1, d - 1))} />
                  <ZButton title="+" variant="outline" small onPress={() => setCDays((d) => Math.min(30, d + 1))} />
                </View>
              </View>
              <View style={styles.row}>
                <ZText>{t('Avisar a todos los celulares')}</ZText>
                <Switch value={cNotify} onValueChange={setCNotify} trackColor={{ true: colors.accent }} />
              </View>
              <ZButton title={t('Crear reto')} onPress={createChallenge} loading={cBusy} disabled={cTitle.trim().length < 3} style={styles.gap} />
            </View>
          }
          renderItem={({ item: c }) => {
            const live = isActive(c.starts_at, c.ends_at);
            return (
              <View style={styles.card}>
                <View style={styles.row}>
                  <ZText variant="bodyStrong" numberOfLines={1} style={{ flex: 1 }}>{c.title}</ZText>
                  <ZText variant="caption" color={live ? 'accent' : 'textMuted'}>{live ? t('Activo') : t('Terminado')}</ZText>
                </View>
                <ZText variant="caption" color="textSecondary">{t('{n} obras', { n: c.entries })}</ZText>
                {live && <View style={styles.actions}><ZButton title={t('Terminar')} variant="outline" small onPress={() => endChallenge(c)} /></View>}
              </View>
            );
          }}
        />
      ) : tab === 'usage' ? (
        <FlatList
          data={usage ? [usage] : []}
          keyExtractor={() => 'usage'}
          contentContainerStyle={styles.list}
          refreshControl={<RefreshControl refreshing={false} onRefresh={load} tintColor={colors.text} />}
          ListEmptyComponent={<ActivityIndicator color={colors.text} style={styles.loader} />}
          renderItem={({ item: u }) => (
            <View style={styles.list}>
              {[
                { label: 'Base de datos', used: u.db_bytes, limit: DB_LIMIT },
                { label: 'Fotos, videos y audios', used: u.storage_bytes, limit: STORAGE_LIMIT },
              ].map((x) => {
                const pct = Math.min(100, (x.used / x.limit) * 100);
                const warn = pct >= 80;
                return (
                  <View key={x.label} style={styles.card}>
                    <View style={styles.row}>
                      <ZText variant="bodyStrong">{t(x.label)}</ZText>
                      <ZText variant="caption" color={warn ? 'danger' : 'textSecondary'}>{mb(x.used)} / {mb(x.limit)}</ZText>
                    </View>
                    <View style={styles.usageTrack}>
                      <View style={[styles.usageFill, { width: `${pct}%`, backgroundColor: warn ? colors.danger : colors.accent }]} />
                    </View>
                    {warn && <ZText variant="caption" color="danger" style={styles.gap}>{t('Te acercas al límite gratis de Supabase.')}</ZText>}
                  </View>
                );
              })}
              <View style={styles.card}>
                <ZText color="textSecondary">{t('Personas')}: {u.users_count}</ZText>
                <ZText color="textSecondary">{t('Publicaciones')}: {u.posts_count}</ZText>
                <ZText color="textSecondary">{t('Mensajes')}: {u.messages_count}</ZText>
                <ZText color="textSecondary">{t('Archivos')}: {u.storage_files}</ZText>
              </View>
              <ZText variant="caption" color="textMuted">{t('Los límites son los del plan gratuito y pueden cambiar. El tráfico de descarga (5 GB al mes) solo se ve en el panel de Supabase.')}</ZText>
            </View>
          )}
        />
      ) : tab === 'feedback' ? (
        <FlatList
          data={notes}
          keyExtractor={(n) => n.id}
          contentContainerStyle={styles.list}
          refreshControl={<RefreshControl refreshing={false} onRefresh={load} tintColor={colors.text} />}
          ListEmptyComponent={loading ? <ActivityIndicator color={colors.text} style={styles.loader} /> : <EmptyState icon="chatbox-ellipses-outline" title={t('Sin comentarios nuevos')} message={t('Los mensajes de "Reportar un problema" aparecerán aquí.')} />}
          renderItem={({ item: n }) => (
            <View style={styles.card}>
              <View style={styles.row}>
                <ZText variant="bodyStrong">{t(n.category)}</ZText>
                <ZText variant="caption" color="textMuted">{timeAgo(n.created_at)}</ZText>
              </View>
              <ZText variant="caption" color="accent" style={styles.reason}>
                @{n.username}{n.app_version ? ` · v${n.app_version}` : ''}
              </ZText>
              <ZText color="textSecondary" style={styles.gap}>{n.message}</ZText>
              <View style={styles.actions}>
                <ZButton title={t('Ver perfil')} variant="outline" small onPress={() => router.push(`/user/${n.username}`)} />
                <ZButton
                  title={t('Listo')}
                  small
                  onPress={async () => {
                    const r = await moderationService.resolveFeedback(n.id);
                    if (r.ok) setNotes((cur) => cur.filter((x) => x.id !== n.id));
                    else setError(r.error);
                  }}
                />
              </View>
            </View>
          )}
        />
      ) : tab === 'reports' ? (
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
  usageTrack: { height: 8, borderRadius: 4, backgroundColor: colors.surfaceElevated, overflow: 'hidden', marginTop: spacing.sm },
  usageFill: { height: 8, borderRadius: 4 },
  pad: { paddingHorizontal: spacing.lg },
  list: { padding: spacing.lg, gap: spacing.md },
  loader: { marginTop: spacing.xl },
  card: { borderWidth: 1, borderColor: colors.border, borderRadius: radius.lg, padding: spacing.md, backgroundColor: colors.surface },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  reason: { marginTop: 2 },
  gap: { marginTop: spacing.sm },
  link: { marginTop: spacing.xs, textDecorationLine: 'underline' },
  input: { marginTop: spacing.sm, color: colors.text, fontFamily: fonts.regular, borderWidth: 1, borderColor: colors.border, borderRadius: radius.md, paddingHorizontal: spacing.md, paddingVertical: spacing.sm },
  multi: { minHeight: 70, textAlignVertical: 'top' },
  chip: { borderWidth: 1, borderColor: colors.border, borderRadius: radius.pill, paddingHorizontal: spacing.md, paddingVertical: 6 },
  chipOn: { backgroundColor: colors.accent, borderColor: colors.accent },
  image: { marginTop: spacing.sm, height: 180, borderRadius: radius.md, backgroundColor: colors.surfaceElevated },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginTop: spacing.md },
});
