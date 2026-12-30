// Perfil de otra persona: seguir, enviar mensaje, ver publicaciones, bloquear y reportar.
// Respeta cuentas privadas: sin seguir, solo se ve la cabecera (y las reglas del servidor lo garantizan).
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { EmptyState, FormNotice, Header, IconButton, PostGrid, ProfileHeader, Screen, IconTabs, ZButton } from '@/components';
import type { FollowState } from '@/components';
import { useAuth } from '@/context/AuthContext';
import { useProfilePosts } from '@/hooks/useProfilePosts';
import { followService } from '@/services/followService';
import { messageService } from '@/services/messageService';
import { profileService } from '@/services/profileService';
import type { Profile } from '@/types';
import { colors, spacing } from '@/theme';
import { ZAlert } from '@/components/ZAlert';
import { useMomentRing } from '@/hooks/useMomentRing';
import { useBadges } from '@/hooks/useBadges';
import { useT } from '@/i18n/useT';

type Tab = 'posts' | 'videos';

const TABS: { key: Tab; label: string; icon: 'grid-outline' | 'film-outline' }[] = [
  { key: 'posts', label: 'Publicaciones', icon: 'grid-outline' },
  { key: 'videos', label: 'Reels', icon: 'film-outline' },
];

export default function UserProfileScreen() {
  const t = useT();
  const { username } = useLocalSearchParams<{ username: string }>();
  const { user } = useAuth();
  const [tab, setTab] = useState<Tab>('posts');
  const [profile, setProfile] = useState<Profile | null>(null);
  const [status, setStatus] = useState<'loading' | 'ready' | 'missing'>('loading');
  const [followState, setFollowState] = useState<FollowState>('none');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string>();

  const isMe = !!profile && profile.id === user?.id;
  const canSee = !!profile && (!profile.is_private || followState === 'following' || isMe);
  const momentRing = useMomentRing(profile?.id, !!profile);
  const { badges } = useBadges(profile?.id, canSee);
  const { posts, loading: postsLoading, hasMore, loadingMore, loadMore } = useProfilePosts(canSee ? profile?.id : undefined, tab);

  const load = useCallback(async () => {
    if (!username || !user) return;
    const p = await profileService.getByUsername(username);
    if (!p) return setStatus('missing');
    setProfile(p);
    if (p.id !== user.id) setFollowState(await followService.getStatus(user.id, p.id));
    setStatus('ready');
  }, [username, user]);

  useEffect(() => {
    void load();
  }, [load]);

  const toggleFollow = async () => {
    if (!profile || busy) return;
    setNotice(undefined);
    if (followState === 'none') {
      setBusy(true);
      const r = await followService.follow(profile.id);
      setBusy(false);
      if (!r.ok) return setNotice(r.error);
      setFollowState(r.state);
      void load();
      return;
    }
    const doUnfollow = async () => {
      setBusy(true);
      const r = await followService.unfollow(profile.id);
      setBusy(false);
      if (!r.ok) return setNotice(r.error);
      setFollowState('none');
      void load();
    };
    if (followState === 'requested') return void doUnfollow();
    ZAlert.alert(t('¿Dejar de seguir a @{username}?', { username: profile.username }), undefined, [
      { text: t('Cancelar'), style: 'cancel' },
      { text: t('Dejar de seguir'), style: 'destructive', onPress: doUnfollow },
    ]);
  };

  const sendMessage = async () => {
    if (!profile) return;
    setNotice(undefined);
    const r = await messageService.startDirect(profile.id);
    if (!r.ok) return setNotice(r.error);
    router.push(`/chat/${r.data}`);
  };

  const menu = () => {
    if (!profile || isMe) return;
    ZAlert.alert(`@${profile.username}`, undefined, [
      { text: t('Reportar'), onPress: () => router.push(`/report?type=user&id=${profile.id}`) },
      {
        text: t('Bloquear'),
        style: 'destructive',
        onPress: () =>
          ZAlert.alert(
            t('¿Bloquear a @{username}?', { username: profile.username }),
            t('No podrá ver tu perfil ni escribirte, y tú dejarás de ver el suyo. Se eliminarán los seguimientos entre ustedes.'),
            [
              { text: t('Cancelar'), style: 'cancel' },
              {
                text: t('Bloquear'),
                style: 'destructive',
                onPress: async () => {
                  const r = await followService.block(profile.id);
                  if (!r.ok) return setNotice(r.error);
                  router.back();
                },
              },
            ],
          ),
      },
      { text: t('Cancelar'), style: 'cancel' },
    ]);
  };

  return (
    <Screen padded={false}>
      <View style={styles.pad}>
        <Header
          title={`@${username}`}
          right={!isMe && profile ? <IconButton name="ellipsis-vertical" size={20} label={t('Más opciones (bloquear, reportar)')} onPress={menu} /> : undefined}
        />
      </View>
      <ScrollView showsVerticalScrollIndicator={false}>
        {status === 'loading' && <ActivityIndicator color={colors.text} style={styles.loader} />}
        {status === 'missing' && (
          <EmptyState
            icon="person-outline"
            title={t('Usuario no disponible')}
            message={t('Esta cuenta no existe o no puedes verla.')}
            actionLabel={t('Volver')}
            onAction={() => router.back()}
          />
        )}

        {profile && status === 'ready' && (
          <>
            <ProfileHeader
              profile={profile}
              isMe={isMe}
              followState={followState}
              momentRing={momentRing}
              badges={canSee ? badges : undefined}
              onPressBadges={() => router.push(`/badges/${profile.username}`)}
              onPressAvatar={() => router.push(`/moments/${profile.id}`)}
              onEdit={() => router.push('/settings/edit-profile')}
              onFollow={toggleFollow}
              onMessage={sendMessage}
              onPressFollowers={canSee ? () => router.push(`/follows/${profile.username}?tab=followers`) : undefined}
              onPressFollowing={canSee ? () => router.push(`/follows/${profile.username}?tab=following`) : undefined}
            />
            {!!notice && (
              <View style={styles.notice}>
                <FormNotice message={notice} />
              </View>
            )}

            {canSee ? (
              <>
                <IconTabs tabs={TABS.map((x) => ({ ...x, label: t(x.label) }))} active={tab} onChange={setTab} />
                {postsLoading ? (
                  <ActivityIndicator color={colors.text} style={styles.loader} />
                ) : posts.length > 0 ? (
                  <>
                    <PostGrid posts={posts} onPressPost={(p) => router.push(`/post/${p.id}`)} />
                    {hasMore && <ZButton title={t('Ver más')} variant="ghost" loading={loadingMore} onPress={loadMore} style={styles.more} />}
                  </>
                ) : (
                  <EmptyState icon="grid-outline" title={t('Sin publicaciones')} />
                )}
              </>
            ) : (
              <EmptyState
                icon="lock-closed-outline"
                title={t('Esta cuenta es privada')}
                message={
                  followState === 'requested'
                    ? t('Tu solicitud está pendiente. Verás sus publicaciones cuando la acepte.')
                    : t('Sigue a esta cuenta para ver sus fotos y videos.')
                }
              />
            )}
          </>
        )}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  pad: { paddingHorizontal: spacing.lg },
  loader: { marginVertical: spacing.xxl },
  notice: { paddingHorizontal: spacing.lg },
  more: { marginVertical: spacing.lg },
});
