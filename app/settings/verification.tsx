// Verificación de cuenta: solicitar la Z azul (creadores de contenido, artistas, actores, etc.).
// La revisión es manual: se comprueba que los enlaces oficiales correspondan a la misma persona.
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { FormNotice, Header, Screen, VerifiedBadge, ZButton, ZText } from '@/components';
import { MAX_LINKS, MAX_REASON, MIN_REASON, VERIFICATION_CATEGORIES, cleanRequest } from '@/constants/verification';
import { useAuth } from '@/context/AuthContext';
import { verificationService } from '@/services/verificationService';
import type { VerificationCategory, VerificationRequest } from '@/types';
import { colors, fonts, radius, spacing } from '@/theme';
import { scaleText } from '@/theme/textScale';
import { useT } from '@/i18n/useT';
import { dateLocale } from '@/i18n';

const COOLDOWN_DAYS = 30;

export default function VerificationScreen() {
  const t = useT();
  const { profile, refreshProfile } = useAuth();
  const [loading, setLoading] = useState(true);
  const [mine, setMine] = useState<VerificationRequest | null>(null);
  const [category, setCategory] = useState<VerificationCategory>();
  const [links, setLinks] = useState<string[]>(['']);
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string>();

  const load = useCallback(async () => {
    setMine(await verificationService.getMine());
    setLoading(false);
  }, []);

  useEffect(() => {
    void load();
    void refreshProfile(); // por si la aprobaron mientras la app estaba abierta
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [load]);

  const verified = !!profile?.is_verified;
  const cleaned = cleanRequest(links, reason);
  const canSend = !!category && cleaned.ok && !busy;
  const setLink = (i: number, v: string) => setLinks((l) => l.map((x, j) => (j === i ? v : x)));

  const submit = async () => {
    if (!category) return;
    setBusy(true);
    setNotice(undefined);
    const r = await verificationService.request(category, cleaned.links, reason);
    setBusy(false);
    if (!r.ok) return setNotice(r.error);
    await load();
  };

  // Un rechazo bloquea volver a pedir durante 30 días.
  const retryAt =
    mine?.status === 'rejected' && mine.reviewed_at ? new Date(new Date(mine.reviewed_at).getTime() + COOLDOWN_DAYS * 86400000) : null;
  const waiting = !!retryAt && retryAt.getTime() > Date.now();

  return (
    <Screen scroll keyboard>
      <Header title={t('Verificación')} />

      {loading ? (
        <ActivityIndicator color={colors.text} style={styles.loader} />
      ) : verified ? (
        <StateCard
          icon={<VerifiedBadge size={34} />}
          title={t('Tu cuenta está verificada')}
          text={t('La Z azul junto a tu nombre indica que ZONE comprobó que eres quien dices ser.')}
        />
      ) : mine?.status === 'pending' ? (
        <StateCard
          icon={<Ionicons name="time-outline" size={34} color={colors.accent} />}
          title={t('Tu solicitud está en revisión')}
          text={t('Te avisaremos con una notificación cuando tengamos una respuesta.')}
        />
      ) : waiting ? (
        <StateCard
          icon={<Ionicons name="close-circle-outline" size={34} color={colors.textSecondary} />}
          title={t('No pudimos aprobar tu solicitud')}
          text={`${mine?.review_note ? mine.review_note + '\n\n' : ''}${t('Podrás volver a pedirla el {date}.', { date: retryAt!.toLocaleDateString(dateLocale(), { day: 'numeric', month: 'long', year: 'numeric' }) })}`}
        />
      ) : (
        <>
          <ZText color="textSecondary" style={styles.intro}>
            {t('La Z azul es para personas que se dedican a las redes, la actuación, el arte, el deporte o el periodismo. Revisamos cada solicitud a mano.')}
          </ZText>

          <ZText variant="caption" color="textSecondary" style={styles.label}>
            {t('¿A qué te dedicas?')}
          </ZText>
          <View style={styles.cats}>
            {VERIFICATION_CATEGORIES.map((c) => {
              const on = category === c.value;
              return (
                <Pressable key={c.value} onPress={() => setCategory(c.value)} accessibilityRole="button" accessibilityState={{ selected: on }} style={[styles.cat, on && styles.catOn]}>
                  <Ionicons name={c.icon} size={16} color={on ? colors.onAccent : colors.verified} />
                  <ZText variant="caption" style={[styles.catText, on && { color: colors.onAccent }]}>
                    {t(c.label)}
                  </ZText>
                </Pressable>
              );
            })}
          </View>

          <ZText variant="caption" color="textSecondary" style={styles.label}>
            {t('Enlaces oficiales (tus otras redes o páginas)')}
          </ZText>
          {links.map((l, i) => (
            <TextInput
              key={i}
              style={scaleText(styles.input)}
              placeholder="https://instagram.com/tu_usuario"
              placeholderTextColor={colors.textMuted}
              autoCapitalize="none"
              autoCorrect={false}
              keyboardType="url"
              value={l}
              onChangeText={(v) => setLink(i, v)}
            />
          ))}
          {links.length < MAX_LINKS && (
            <Pressable onPress={() => setLinks((l) => [...l, ''])} accessibilityRole="button" style={styles.addLink}>
              <Ionicons name="add" size={18} color={colors.accent} />
              <ZText variant="caption" style={styles.addText}>
                {t('Agregar otro enlace')}
              </ZText>
            </Pressable>
          )}

          <ZText variant="caption" color="textSecondary" style={styles.label}>
            {t('¿Por qué deberías estar verificado?')}
          </ZText>
          <TextInput
            style={scaleText([styles.input, styles.area])}
            placeholder={t('Cuéntanos quién eres y qué haces')}
            placeholderTextColor={colors.textMuted}
            multiline
            maxLength={MAX_REASON}
            value={reason}
            onChangeText={setReason}
            textAlignVertical="top"
          />
          <ZText variant="small" color="textMuted" style={styles.count}>
            {reason.trim().length < MIN_REASON ? t('Mínimo {n} caracteres', { n: MIN_REASON }) : `${reason.length}/${MAX_REASON}`}
          </ZText>

          <ZText variant="small" color="textMuted" style={styles.note}>
            {t('Los enlaces deben empezar con https:// y mostrar que eres la misma persona. Si no podemos comprobarlo, la solicitud se rechaza y podrás volver a pedirla pasados 30 días.')}
          </ZText>

          {!!notice && <FormNotice message={notice} />}
          <ZButton title={t('Enviar solicitud')} disabled={!canSend} loading={busy} onPress={submit} style={styles.send} />
        </>
      )}
    </Screen>
  );
}

function StateCard({ icon, title, text }: { icon: React.ReactNode; title: string; text: string }) {
  return (
    <View style={styles.card}>
      {icon}
      <ZText variant="heading" center style={styles.cardTitle}>
        {title}
      </ZText>
      <ZText color="textSecondary" center>
        {text}
      </ZText>
    </View>
  );
}

const styles = StyleSheet.create({
  loader: { marginTop: spacing.xxl },
  intro: { marginTop: spacing.md },
  label: { marginTop: spacing.xl, marginBottom: spacing.sm },
  cats: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  cat: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: colors.border, borderRadius: radius.pill, paddingHorizontal: 14, paddingVertical: 8 },
  catOn: { backgroundColor: colors.verified, borderColor: colors.verified },
  catText: { marginLeft: 6, fontFamily: fonts.medium },
  input: { borderWidth: 1, borderColor: colors.border, borderRadius: radius.lg, paddingHorizontal: spacing.md, paddingVertical: 12, color: colors.text, fontFamily: fonts.regular, fontSize: 15, marginBottom: spacing.sm },
  area: { minHeight: 110, maxHeight: 220 },
  addLink: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', paddingVertical: spacing.xs },
  addText: { color: colors.accent, marginLeft: 4, fontFamily: fonts.medium },
  count: { alignSelf: 'flex-end' },
  note: { marginTop: spacing.lg },
  send: { marginTop: spacing.xl, marginBottom: spacing.xl },
  card: { alignItems: 'center', marginTop: spacing.xxl, padding: spacing.xl, borderRadius: 24, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface },
  cardTitle: { marginTop: spacing.md, marginBottom: spacing.sm },
});
