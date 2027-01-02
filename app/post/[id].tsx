// Publicación completa con sus comentarios.
import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, FlatList, Platform, Pressable, StyleSheet, TextInput, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { applyMention } from '@/utils/mentions';
import { CommentRow, EmptyState, FormNotice, Header, MentionSuggestions, PostCard, ZButton, ZText } from '@/components';
import { useAuth } from '@/context/AuthContext';
import { postService } from '@/services/postService';
import type { Comment, Post, Profile } from '@/types';
import { colors, fonts, radius, spacing } from '@/theme';
import { ZAlert } from '@/components/ZAlert';
import { postEvents } from '@/utils/postEvents';
import { sharePost } from '@/utils/shareZone';
import { useT } from '@/i18n/useT';
import { scaleText } from '@/theme/textScale';
import { KeyboardSafeView } from '@/components/KeyboardSafeView';

type CommentItem = Comment & { author?: Pick<Profile, 'id' | 'username' | 'display_name' | 'photo_url' | 'is_verified'> };

export default function PostScreen() {
  const t = useT();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { user } = useAuth();
  const userId = user?.id;

  const [post, setPost] = useState<Post | null>(null);
  useEffect(() => postEvents.subscribe((u) => setPost((p) => (p && p.id === u.id ? { ...p, ...u, author: p.author } : p))), []);
  const [state, setState] = useState<'loading' | 'ready' | 'missing' | 'error'>('loading');
  const [liked, setLiked] = useState(false);
  const [saved, setSaved] = useState(false);
  const [comments, setComments] = useState<CommentItem[]>([]);
  const [likedComments, setLikedComments] = useState<Set<string>>(new Set());
  const [ended, setEnded] = useState(false);
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const [notice, setNotice] = useState<string>();
  const busy = useRef(false);

  const loadComments = useCallback(
    async (before?: string) => {
      if (!id) return;
      const page = await postService.getComments(id, before);
      const liked = userId ? await postService.getLikedCommentIds(page.map((c) => c.id), userId) : new Set<string>();
      setComments((old) => {
        const base = before ? old : [];
        const seen = new Set(base.map((c) => c.id));
        return [...base, ...(page as CommentItem[]).filter((c) => !seen.has(c.id))];
      });
      setLikedComments((s) => new Set([...(before ? s : []), ...liked]));
      if (page.length === 0) setEnded(true);
    },
    [id, userId],
  );

  useEffect(() => {
    if (!id || !userId) return;
    let cancelled = false;
    (async () => {
      try {
        const p = await postService.getById(id);
        if (cancelled) return;
        if (!p) return setState('missing');
        setPost(p);
        if (p.user_id !== userId) void postService.recordViews([p.id]);
        const [l, s] = await Promise.all([
          postService.getLikedIds([id], userId),
          postService.getSavedIds([id], userId),
        ]);
        setLiked(l.has(id));
        setSaved(s.has(id));
        await loadComments();
        if (!cancelled) setState('ready');
      } catch {
        if (!cancelled) setState('error');
      }
    })();
    return () => { cancelled = true; };
  }, [id, userId, loadComments]);

  const bump = (field: 'likes_count' | 'comments_count', delta: number) =>
    setPost((p) => (p ? { ...p, [field]: Math.max(0, p[field] + delta) } : p));

  const toggleLike = async () => {
    if (!post || !userId) return;
    const was = liked;
    setLiked(!was);
    bump('likes_count', was ? -1 : 1);
    const r = was ? await postService.unlike(post.id, userId) : await postService.like(post.id, userId);
    if (!r.ok) { setLiked(was); bump('likes_count', was ? 1 : -1); }
  };

  const toggleSave = async () => {
    if (!post || !userId) return;
    const was = saved;
    setSaved(!was);
    const r = was ? await postService.unsave(post.id, userId) : await postService.save(post.id, userId);
    if (!r.ok) setSaved(was);
  };

  const toggleCommentLike = async (c: CommentItem) => {
    if (!userId) return;
    const was = likedComments.has(c.id);
    const apply = (on: boolean) => {
      setLikedComments((s) => { const n = new Set(s); if (on) n.add(c.id); else n.delete(c.id); return n; });
      setComments((list) => list.map((x) => (x.id === c.id ? { ...x, likes_count: Math.max(0, x.likes_count + (on ? 1 : -1)) } : x)));
    };
    apply(!was);
    const r = was ? await postService.unlikeComment(c.id, userId) : await postService.likeComment(c.id, userId);
    if (!r.ok) apply(was);
  };

  const send = async () => {
    const content = text.trim();
    if (!content || !post || !userId || sending) return;
    setSending(true);
    setNotice(undefined);
    const r = await postService.addComment(post.id, userId, content);
    setSending(false);
    if (!r.ok) return setNotice(r.error);
    setText('');
    bump('comments_count', 1);
    setEnded(false);
    await loadComments();
  };

  const removeComment = (c: CommentItem) =>
    ZAlert.alert(t('¿Eliminar comentario?'), undefined, [
      { text: t('Cancelar'), style: 'cancel' },
      {
        text: t('Eliminar'),
        style: 'destructive',
        onPress: async () => {
          const r = await postService.deleteComment(c.id);
          if (!r.ok) return ZAlert.alert(t('No se pudo eliminar'), r.error);
          setComments((list) => list.filter((x) => x.id !== c.id));
          bump('comments_count', -1);
        },
      },
    ]);

  const commentMenu = (c: CommentItem) => {
    const mine = c.user_id === userId;
    const canDelete = mine || post?.user_id === userId;
    ZAlert.alert(t('Comentario'), undefined, [
      ...(canDelete ? [{ text: t('Eliminar'), style: 'destructive' as const, onPress: () => removeComment(c) }] : []),
      ...(!mine ? [{ text: t('Reportar'), onPress: () => router.push(`/report?type=comment&id=${c.id}`) }] : []),
      { text: t('Cancelar'), style: 'cancel' as const },
    ]);
  };

  const postMenu = () => {
    if (!post) return;
    if (post.user_id === userId) {
      ZAlert.alert(t('Tu publicación'), undefined, [
        { text: t('Estadísticas'), onPress: () => router.push(`/post-stats/${post.id}`) },
        { text: t('Editar'), onPress: () => router.push(`/edit-post/${post.id}`) },
        {
          text: t('Eliminar'),
          style: 'destructive',
          onPress: () =>
            ZAlert.alert(t('¿Eliminar publicación?'), t('Esta acción no se puede deshacer.'), [
              { text: t('Cancelar'), style: 'cancel' },
              {
                text: t('Eliminar'),
                style: 'destructive',
                onPress: async () => {
                  const r = await postService.deletePost(post.id);
                  if (r.ok) router.back();
                  else ZAlert.alert(t('No se pudo eliminar'), r.error);
                },
              },
            ]),
        },
        { text: t('Cancelar'), style: 'cancel' },
      ]);
    } else {
      ZAlert.alert(t('Publicación'), undefined, [
        { text: t('Reportar'), onPress: () => router.push(`/report?type=post&id=${post.id}`) },
        { text: t('Cancelar'), style: 'cancel' },
      ]);
    }
  };

  const loadMore = async () => {
    if (busy.current || ended || !comments.length) return;
    busy.current = true;
    await loadComments(comments[comments.length - 1].created_at);
    busy.current = false;
  };

  if (state !== 'ready' || !post) {
    return (
      <SafeAreaView style={styles.root} edges={['top']}>
        <Header title={t('Publicación')} />
        {state === 'loading' ? (
          <ActivityIndicator color={colors.text} style={styles.center} />
        ) : (
          <EmptyState
            icon="alert-circle-outline"
            title={state === 'missing' ? t('Publicación no disponible') : t('No se pudo cargar')}
            message={state === 'missing' ? t('Puede que se haya eliminado o que no tengas permiso para verla.') : t('Revisa tu conexión e inténtalo de nuevo.')}
            actionLabel={t('Volver')}
            onAction={() => router.back()}
          />
        )}
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.root} edges={['top', 'bottom']}>
      <Header title={t('Publicación')} />
      <KeyboardSafeView style={styles.flex}>
        <FlatList
          data={comments}
          keyExtractor={(c) => c.id}
          onEndReached={loadMore}
          onEndReachedThreshold={0.5}
          keyboardShouldPersistTaps="handled"
          ListHeaderComponent={
            <PostCard
              post={post}
              liked={liked}
              saved={saved}
              onLike={toggleLike}
              onSave={toggleSave}
              onShare={() => post.author?.username && sharePost(post.author.username, post.description)}
              onMore={postMenu}
              onPressAuthor={() => post.author?.username && router.push(`/user/${post.author.username}`)}
            />
          }
          renderItem={({ item }) => (
            <CommentRow
              comment={item}
              liked={likedComments.has(item.id)}
              onLike={() => toggleCommentLike(item)}
              onMore={() => commentMenu(item)}
              onPressAuthor={() => item.author?.username && router.push(`/user/${item.author.username}`)}
            />
          )}
          ListEmptyComponent={
            <EmptyState icon="chatbubble-outline" title={t('Sin comentarios')} message={t('Sé la primera persona en comentar.')} />
          }
        />
        {!!notice && (
          <View style={styles.notice}>
            <FormNotice message={notice} />
          </View>
        )}
        {post.allow_comments === false ? (
          <View style={styles.inputBar}>
            <ZText color="textSecondary" center style={styles.flex}>
              {t('Los comentarios están desactivados en esta publicación.')}
            </ZText>
          </View>
        ) : (
          <>
          <MentionSuggestions text={text} onPick={(u) => setText((cur) => applyMention(cur, u))} />
          <View style={styles.inputBar}>
            <TextInput
              style={scaleText(styles.input)}
              placeholder={t('Escribe un comentario…')}
              placeholderTextColor={colors.textSecondary}
              selectionColor={colors.text}
              value={text}
              onChangeText={setText}
              maxLength={1000}
              multiline
            />
            <Pressable
              onPress={send}
              disabled={!text.trim() || sending}
              style={[styles.send, (!text.trim() || sending) && styles.sendOff]}
              accessibilityRole="button"
              accessibilityLabel={t('Enviar comentario')}
            >
              {sending ? <ActivityIndicator color={colors.onAccent} /> : <Ionicons name="arrow-up" size={20} color={colors.onAccent} />}
            </Pressable>
          </View>
          </>
        )}
      </KeyboardSafeView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  flex: { flex: 1 },
  center: { marginTop: spacing.xxl },
  notice: { paddingHorizontal: spacing.lg },
  inputBar: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    padding: spacing.md,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.divider,
  },
  input: {
    flex: 1,
    maxHeight: 110,
    minHeight: 42,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.pill,
    color: colors.text,
    fontFamily: fonts.regular,
    fontSize: 15,
  },
  send: {
    width: 42,
    height: 42,
    marginLeft: spacing.sm,
    borderRadius: 21,
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sendOff: { opacity: 0.4 },
});
