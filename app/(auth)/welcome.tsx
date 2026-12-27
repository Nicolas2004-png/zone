// Presentación inicial (solo se ve sin sesión): 3 pantallas deslizables y acceso a crear cuenta o iniciar sesión.
import { useRef, useState } from 'react';
import { FlatList, Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import { router } from 'expo-router';
import { FadeIn, FormNotice, OnboardingArt, Screen, ZButton, ZoneLogo, ZText } from '@/components';
import { isSupabaseConfigured } from '@/lib/supabase';
import { colors, fonts, spacing } from '@/theme';
import { useT } from '@/i18n/useT';

const SLIDES = [
  { title: 'Comparte lo que te gusta', text: 'Fotos, videos y textos en un feed limpio y sin ruido.' },
  { title: 'Momentos y Zona de confort', text: 'Historias de 24 horas y un rincón con color para tu arte e ideas.' },
  { title: 'Tú tienes el control', text: 'Cuentas privadas, bloqueos y reportes. Sin anuncios.' },
];

export default function WelcomeScreen() {
  const t = useT();
  const { width } = useWindowDimensions();
  const [index, setIndex] = useState(0);
  const list = useRef<FlatList>(null);
  const last = index === SLIDES.length - 1;

  const next = () => {
    if (last) return router.push('/register');
    list.current?.scrollToIndex({ index: index + 1, animated: true });
  };

  return (
    <Screen padded={false} edges={['top', 'bottom']}>
      <View style={styles.top}>
        <ZoneLogo wordmarkOnly size={30} />
        {!last && (
          <Pressable onPress={() => router.push('/login')} hitSlop={10} accessibilityRole="button">
            <ZText color="textSecondary">{t('Saltar')}</ZText>
          </Pressable>
        )}
      </View>

      <FlatList
        ref={list}
        data={SLIDES}
        keyExtractor={(s) => s.title}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onMomentumScrollEnd={(e) => setIndex(Math.round(e.nativeEvent.contentOffset.x / width))}
        getItemLayout={(_, i) => ({ length: width, offset: width * i, index: i })}
        renderItem={({ item, index: i }) => (
          <View style={[styles.slide, { width }]}>
            <OnboardingArt index={i} />
            <ZText variant="title" center style={styles.title}>
              {t(item.title)}
            </ZText>
            <ZText color="textSecondary" center style={styles.text}>
              {t(item.text)}
            </ZText>
          </View>
        )}
      />

      <FadeIn delay={300} style={styles.bottom}>
        <View style={styles.dots}>
          {SLIDES.map((s, i) => (
            <View key={s.title} style={[styles.dot, i === index && styles.dotOn]} />
          ))}
        </View>
        {!isSupabaseConfigured && (
          <FormNotice tone="error" message={t('Falta conectar ZONE con Supabase (URL y clave del proyecto).')} />
        )}
        <ZButton title={last ? t('Empezar') : t('Siguiente')} onPress={next} />
        <View style={styles.login}>
          <ZText variant="caption" color="textSecondary">
            {t('¿Ya tienes una cuenta?')}{' '}
          </ZText>
          <Pressable onPress={() => router.push('/login')} hitSlop={8}>
            <ZText variant="caption" style={styles.link}>
              {t('Iniciar sesión')}
            </ZText>
          </Pressable>
        </View>
        <ZText variant="small" color="textMuted" center style={styles.legal}>
          {t('Al continuar aceptas las')}{' '}
          <ZText variant="small" color="textSecondary" style={styles.underline} onPress={() => router.push('/terms')}>
            {t('Condiciones de uso')}
          </ZText>{' '}
          {t('y la')}{' '}
          <ZText variant="small" color="textSecondary" style={styles.underline} onPress={() => router.push('/privacy')}>
            {t('Política de privacidad')}
          </ZText>
          .
        </ZText>
      </FadeIn>
    </Screen>
  );
}

const styles = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: spacing.xl, paddingTop: spacing.md },
  slide: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: spacing.xl },
  title: { marginTop: spacing.xl },
  text: { marginTop: spacing.sm, paddingHorizontal: spacing.lg },
  bottom: { paddingHorizontal: spacing.xl, paddingBottom: spacing.lg },
  dots: { flexDirection: 'row', justifyContent: 'center', gap: 8, marginBottom: spacing.lg },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.divider },
  dotOn: { width: 26, backgroundColor: colors.accent },
  login: { flexDirection: 'row', justifyContent: 'center', marginTop: spacing.lg },
  link: { fontFamily: fonts.semibold },
  legal: { marginTop: spacing.md },
  underline: { textDecorationLine: 'underline' },
});
