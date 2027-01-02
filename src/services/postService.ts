// Servicio de publicaciones: feed, likes, guardados y comentarios.
// Las fotos se comprimen en el teléfono y se suben al bucket "posts" (carpeta propia de cada usuario).
import { manipulateAsync, SaveFormat } from 'expo-image-manipulator';
import { isSupabaseConfigured, supabase } from '@/lib/supabase';
import { uploadFile } from '@/lib/uploadFile';
import { base64ToBytes } from '@/utils/base64';
import type { Collection, Comment, ComfortCategory, Poll, Post } from '@/types';
import { tr } from '@/i18n';

export type FeedTab = 'for_you' | 'following' | 'trending';
export type ActionResult = { ok: true } | { ok: false; error: string };

const PAGE_SIZE = 15;
const AUTHOR_FIELDS = 'id, username, display_name, photo_url, is_verified';

type PostRow = Omit<Post, 'media_url' | 'thumbnail_url' | 'author'> & {
  media_path: string | null;
  thumbnail_path: string | null;
};
export type PostExtras = { location?: string; allowComments?: boolean };
function extraFields(x?: PostExtras) {
  return { location: x?.location?.trim() || null, allow_comments: x?.allowComments ?? true };
}
type Author = NonNullable<Post['author']>;

function publicUrl(path: string | null): string | null {
  return path ? supabase.storage.from('posts').getPublicUrl(path).data.publicUrl : null;
}

/** Une cada publicación con su autor y convierte las rutas de archivo en direcciones. */
async function hydrate(rows: PostRow[]): Promise<Post[]> {
  if (rows.length === 0) return [];
  const ids = [...new Set(rows.map((r) => r.user_id))];
  const { data } = await supabase.from('profiles').select(AUTHOR_FIELDS).in('id', ids);
  const authors = new Map((data as Author[] | null)?.map((a) => [a.id, a]));
  return rows.map(({ media_path, thumbnail_path, ...rest }) => ({
    ...rest,
    media_url: publicUrl(media_path),
    thumbnail_url: publicUrl(thumbnail_path),
    author: authors.get(rest.user_id),
  }));
}

/** Campos extra al compartir en la Zona de confort (la obra se declara propia o con permiso). */
export type ComfortInput = ComfortCategory | { category: ComfortCategory; challengeId?: string };
function comfortFields(comfort?: ComfortInput) {
  if (!comfort) return {};
  const c = typeof comfort === 'string' ? { category: comfort, challengeId: undefined } : comfort;
  return {
    comfort_category: c.category,
    comfort_original: true,
    ...(c.challengeId ? { challenge_id: c.challengeId } : {}),
  };
}

function fail(error: { message?: string } | null): ActionResult {
  const raw = error?.message ?? '';
  if (/fetch|network/i.test(raw)) return { ok: false, error: tr('Sin conexión. Revisa tu internet e inténtalo de nuevo.') };
  if (/zone_rate_limit/.test(raw)) return { ok: false, error: tr('Vas muy rápido. Espera un momento e inténtalo de nuevo.') };
  if (/zone_challenge_closed/.test(raw)) return { ok: false, error: tr('Este reto ya terminó.') };
  if (/zone_challenge_category/.test(raw)) return { ok: false, error: tr('Este reto pide otra categoría.') };
  if (/zone_poll_closed/.test(raw)) return { ok: false, error: tr('Esta encuesta ya terminó.') };
  if (/zone_already_voted/.test(raw)) return { ok: false, error: tr('Ya votaste en esta encuesta.') };
  if (/zone_poll_(options|duplicates)/.test(raw)) return { ok: false, error: tr('Escribe de 2 a 4 opciones distintas.') };
  if (/zone_poll_option_long/.test(raw)) return { ok: false, error: tr('Cada opción puede tener hasta 40 letras.') };
  if (/zone_collections_limit/.test(raw)) return { ok: false, error: tr('Ya tienes 20 colecciones, el máximo.') };
  if (/collections_user_name_idx/.test(raw)) return { ok: false, error: tr('Ya tienes una colección con ese nombre.') };
  if (/zone_poll_question/.test(raw)) return { ok: false, error: tr('Escribe la pregunta de la encuesta.') };
  if (/row-level security|permission denied/i.test(raw)) return { ok: false, error: tr('No tienes permiso para hacer esto.') };
  return { ok: false, error: tr('Ocurrió un error inesperado. Inténtalo de nuevo.') };
}

export const postService = {
  /**
   * Feed paginado. Para "for_you" y "following" pasa `cursor` = created_at del último post;
   * para "trending" pasa `offset` = cuántos ya cargaste.
   */
  async getFeed(tab: FeedTab, opts: { cursor?: string; offset?: number } = {}): Promise<Post[]> {
    if (!isSupabaseConfigured) return [];
    let res;
    if (tab === 'trending') {
      res = await supabase.rpc('feed_trending', { p_offset: opts.offset ?? 0, p_limit: PAGE_SIZE });
    } else if (tab === 'following') {
      res = await supabase.rpc('feed_following', { p_before: opts.cursor ?? null, p_limit: PAGE_SIZE });
    } else {
      let q = supabase.from('posts').select('*').order('created_at', { ascending: false }).limit(PAGE_SIZE);
      if (opts.cursor) q = q.lt('created_at', opts.cursor);
      res = await q;
    }
    if (res.error || !res.data) return [];
    return hydrate(res.data as PostRow[]);
  },

  /** Publicaciones de un usuario (perfil). `type` filtra la pestaña Fotos / Videos. */
  async getByUser(userId: string, opts: { type?: 'image' | 'video'; cursor?: string } = {}): Promise<Post[]> {
    let q = supabase
      .from('posts')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(PAGE_SIZE * 2);
    if (opts.type) q = q.eq('media_type', opts.type);
    if (opts.cursor) q = q.lt('created_at', opts.cursor);
    const { data, error } = await q;
    if (error || !data) return [];
    return hydrate(data as PostRow[]);
  },

  /**
   * Explorar: publicaciones por texto y/o tipo, las más populares primero.
   * Solo devuelve lo que la persona puede ver (lo garantiza el servidor).
   */
  async explore(opts: { term?: string; type?: 'image' | 'video'; limit?: number } = {}): Promise<Post[]> {
    let q = supabase
      .from('posts')
      .select('*')
      .order('likes_count', { ascending: false })
      .order('created_at', { ascending: false })
      .limit(opts.limit ?? 30);
    if (opts.type) q = q.eq('media_type', opts.type);
    const term = opts.term?.replace(/[%,()*\\:"]/g, ' ').trim();
    if (term) q = q.or(`description.ilike.%${term}%,location.ilike.%${term}%`);
    const { data, error } = await q;
    if (error || !data) return [];
    return hydrate(data as PostRow[]);
  },

  /** Crea una encuesta (publicación de texto con 2 a 4 opciones). */
  async createPoll(input: {
    question: string;
    options: string[];
    days: 1 | 3 | 7;
    visibility: 'public' | 'followers';
    allowComments: boolean;
    location?: string;
  }): Promise<ActionResult> {
    const { error } = await supabase.rpc('create_poll_post', {
      p_question: input.question,
      p_options: input.options,
      p_days: input.days,
      p_visibility: input.visibility,
      p_allow_comments: input.allowComments,
      p_location: input.location?.trim() || null,
    });
    return error ? fail(error) : { ok: true };
  },

  /** Opciones y resultados de una encuesta (null si no existe o no se puede ver). */
  async getPoll(postId: string): Promise<Poll | null> {
    const { data, error } = await supabase.rpc('polls_for_posts', { p_ids: [postId] });
    if (error || !data || data.length === 0) return null;
    const rows = data as {
      option_id: string;
      option_position: number;
      label: string;
      votes: number | null;
      my_option: string | null;
      ends_at: string;
      total: number | null;
    }[];
    return {
      options: rows.map((r) => ({ id: r.option_id, position: r.option_position, label: r.label, votes: r.votes === null ? null : Number(r.votes) })),
      myOption: rows[0].my_option,
      endsAt: rows[0].ends_at,
      total: rows[0].total === null ? null : Number(rows[0].total),
    };
  },

  async votePoll(postId: string, optionId: string): Promise<ActionResult> {
    const { error } = await supabase.rpc('vote_poll', { p_post: postId, p_option: optionId });
    return error ? fail(error) : { ok: true };
  },

  /** Hashtags que empiezan con lo que se escribe. */
  async searchHashtags(term: string, limit = 6): Promise<{ tag: string; posts_count: number }[]> {
    if (!isSupabaseConfigured || !term.trim()) return [];
    const { data, error } = await supabase.rpc('search_hashtags', { p_q: term, p_limit: limit });
    return error || !data ? [] : (data as { tag: string; posts_count: number }[]).map((r) => ({ ...r, posts_count: Number(r.posts_count) }));
  },

  /** Etiquetas de moda de la semana. */
  async trendingHashtags(limit = 12): Promise<{ tag: string; posts_count: number }[]> {
    if (!isSupabaseConfigured) return [];
    const { data, error } = await supabase.rpc('trending_hashtags', { p_limit: limit });
    return error || !data ? [] : (data as { tag: string; posts_count: number }[]);
  },

  /** Publicaciones de un hashtag, de la más reciente a la más antigua. */
  async byHashtag(tag: string, cursor?: string): Promise<Post[]> {
    if (!isSupabaseConfigured) return [];
    const { data, error } = await supabase.rpc('posts_by_hashtag', { p_tag: tag, p_before: cursor ?? null, p_limit: PAGE_SIZE });
    if (error || !data) return [];
    return hydrate(data as PostRow[]);
  },

  /** Zona de confort: obras compartidas allí (más recientes primero). `category` filtra por categoría. */
  async getComfort(
    opts: { category?: ComfortCategory; cursor?: string; challengeId?: string; top?: boolean } = {},
  ): Promise<Post[]> {
    if (!isSupabaseConfigured) return [];
    let q = supabase.from('posts').select('*').not('comfort_category', 'is', null);
    if (opts.challengeId) q = q.eq('challenge_id', opts.challengeId);
    // "Más votadas" no se pagina (hasta 50 obras); "Recientes" sí.
    q = opts.top
      ? q.order('likes_count', { ascending: false }).order('created_at', { ascending: false }).limit(50)
      : q.order('created_at', { ascending: false }).limit(PAGE_SIZE);
    if (opts.category) q = q.eq('comfort_category', opts.category);
    if (opts.cursor && !opts.top) q = q.lt('created_at', opts.cursor);
    const { data, error } = await q;
    if (error || !data) return [];
    return hydrate(data as PostRow[]);
  },

  async getById(id: string): Promise<Post | null> {
    const { data, error } = await supabase.from('posts').select('*').eq('id', id).maybeSingle();
    if (error || !data) return null;
    return (await hydrate([data as PostRow]))[0] ?? null;
  },

  /** Publicación de solo texto. (Fotos y videos: Fase 7.) */
  async createText(
    userId: string,
    description: string,
    visibility: 'public' | 'followers',
    comfort?: ComfortInput,
    extras?: PostExtras,
  ): Promise<ActionResult> {
    const { error } = await supabase
      .from('posts')
      .insert({ user_id: userId, description: description.trim(), media_type: 'text', visibility, ...comfortFields(comfort), ...extraFields(extras) });
    return error ? fail(error) : { ok: true };
  },

  /**
   * Publica una foto (con texto opcional). La foto se reduce a 1080 px de ancho y se guarda como JPEG
   * (normalmente 150–400 KB), para cuidar el espacio gratuito y que cargue rápido.
   */
  async createImage(
    userId: string,
    imageUri: string,
    description: string,
    visibility: 'public' | 'followers',
    comfort?: ComfortInput,
    extras?: PostExtras,
  ): Promise<ActionResult> {
    if (!isSupabaseConfigured) return { ok: false, error: tr('ZONE no está conectada a Supabase.') };
    const path = `${userId}/${Date.now()}-${Math.random().toString(36).slice(2, 10)}.jpg`;
    try {
      const small = await manipulateAsync(imageUri, [{ resize: { width: 1080 } }], {
        compress: 0.8,
        format: SaveFormat.JPEG,
        base64: true,
      });
      // Se sube desde base64 (más fiable en el teléfono que leer el archivo con fetch).
      const body = small.base64 ? base64ToBytes(small.base64) : new Uint8Array(0);
      if (body.length === 0) return { ok: false, error: tr('No se pudo leer la foto. Elige otra imagen.') };
      const up = await supabase.storage.from('posts').upload(path, body, { contentType: 'image/jpeg', upsert: false });
      if (up.error) return fail(up.error);

      const { error } = await supabase.from('posts').insert({
        user_id: userId,
        description: description.trim(),
        media_type: 'image',
        media_path: path,
        visibility,
        ...comfortFields(comfort),
        ...extraFields(extras),
      });
      if (error) {
        await supabase.storage.from('posts').remove([path]); // no dejar archivos huérfanos
        return fail(error);
      }
      return { ok: true };
    } catch (e) {
      return fail(e as Error);
    }
  },

  /**
   * Publica un video (máx. 50 MB, lo fija el bucket). Se sube leyendo el archivo directamente
   * desde el teléfono (ver lib/uploadFile), sin cargarlo entero en memoria.
   */
  async createVideo(
    userId: string,
    video: { uri: string; mimeType?: string },
    description: string,
    visibility: 'public' | 'followers',
    comfort?: ComfortInput,
    extras?: PostExtras,
  ): Promise<ActionResult> {
    if (!isSupabaseConfigured) return { ok: false, error: tr('ZONE no está conectada a Supabase.') };
    const type = video.mimeType === 'video/quicktime' ? 'video/quicktime' : 'video/mp4';
    const ext = type === 'video/quicktime' ? 'mov' : 'mp4';
    const path = `${userId}/${Date.now()}-${Math.random().toString(36).slice(2, 10)}.${ext}`;
    try {
      const problem = await uploadFile('posts', path, video.uri, type);
      if (problem) return { ok: false, error: tr('No se pudo subir el video ({problem}).', { problem }) };

      const { error } = await supabase.from('posts').insert({
        user_id: userId,
        description: description.trim(),
        media_type: 'video',
        media_path: path,
        visibility,
        ...comfortFields(comfort),
        ...extraFields(extras),
      });
      if (error) {
        await supabase.storage.from('posts').remove([path]);
        return fail(error);
      }
      return { ok: true };
    } catch (e) {
      return fail(e as Error);
    }
  },

  async updatePost(
    id: string,
    patch: { description?: string; visibility?: 'public' | 'followers'; location?: string | null; allow_comments?: boolean },
  ): Promise<ActionResult> {
    const { error } = await supabase.from('posts').update(patch).eq('id', id);
    return error ? fail(error) : { ok: true };
  },

  async deletePost(id: string): Promise<ActionResult> {
    const { error } = await supabase.from('posts').delete().eq('id', id);
    return error ? fail(error) : { ok: true };
  },

  // ----- Likes -----
  async like(postId: string, userId: string): Promise<ActionResult> {
    const { error } = await supabase.from('post_likes').insert({ post_id: postId, user_id: userId });
    // 23505 = ya tenía el like: no es un error para el usuario.
    return error && error.code !== '23505' ? fail(error) : { ok: true };
  },

  async unlike(postId: string, userId: string): Promise<ActionResult> {
    const { error } = await supabase.from('post_likes').delete().eq('post_id', postId).eq('user_id', userId);
    return error ? fail(error) : { ok: true };
  },

  /** De estas publicaciones, ¿a cuáles les di like? */
  async getLikedIds(postIds: string[], userId: string): Promise<Set<string>> {
    if (postIds.length === 0) return new Set();
    const { data } = await supabase.from('post_likes').select('post_id').eq('user_id', userId).in('post_id', postIds);
    return new Set((data ?? []).map((r) => r.post_id as string));
  },

  async getLikedCommentIds(commentIds: string[], userId: string): Promise<Set<string>> {
    if (commentIds.length === 0) return new Set();
    const { data } = await supabase.from('comment_likes').select('comment_id').eq('user_id', userId).in('comment_id', commentIds);
    return new Set((data ?? []).map((r) => r.comment_id as string));
  },

  // ----- Guardados -----
  async save(postId: string, userId: string): Promise<ActionResult> {
    const { error } = await supabase.from('saved_posts').insert({ post_id: postId, user_id: userId });
    return error && error.code !== '23505' ? fail(error) : { ok: true };
  },

  async unsave(postId: string, userId: string): Promise<ActionResult> {
    const { error } = await supabase.from('saved_posts').delete().eq('post_id', postId).eq('user_id', userId);
    return error ? fail(error) : { ok: true };
  },

  async getSavedIds(postIds: string[], userId: string): Promise<Set<string>> {
    if (postIds.length === 0) return new Set();
    const { data } = await supabase.from('saved_posts').select('post_id').eq('user_id', userId).in('post_id', postIds);
    return new Set((data ?? []).map((r) => r.post_id as string));
  },

  /** Mis publicaciones guardadas (pestaña Guardados del perfil). */
  async getSaved(userId: string, cursor?: string, collectionId?: string): Promise<Post[]> {
    let q = supabase
      .from('saved_posts')
      .select('created_at, post:posts(*)')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(PAGE_SIZE * 2);
    if (collectionId) q = q.eq('collection_id', collectionId);
    if (cursor) q = q.lt('created_at', cursor);
    const { data, error } = await q;
    if (error || !data) return [];
    const rows = (data as unknown as { post: PostRow | null }[]).flatMap((r) => (r.post ? [r.post] : []));
    return hydrate(rows);
  },

  // ----- Estadísticas -----
  /** Avisa que estas publicaciones se vieron (el servidor ignora las propias y repetidas). */
  async recordViews(ids: string[]): Promise<void> {
    if (!isSupabaseConfigured || ids.length === 0) return;
    await supabase.rpc('record_post_views', { p_ids: ids.slice(0, 30) });
  },

  /** Cifras de una publicación tuya. */
  async stats(postId: string): Promise<{ views: number; likes: number; comments: number; saves: number; created_at: string } | null> {
    if (!isSupabaseConfigured) return null;
    const { data, error } = await supabase.rpc('post_stats', { p_post: postId });
    const r = (data as { views: number | string; likes: number | string; comments: number | string; saves: number | string; created_at: string }[] | null)?.[0];
    return error || !r ? null : { views: Number(r.views), likes: Number(r.likes), comments: Number(r.comments), saves: Number(r.saves), created_at: r.created_at };
  },

  // ----- Colecciones de guardados -----
  async listCollections(userId: string): Promise<Collection[]> {
    if (!isSupabaseConfigured) return [];
    const { data } = await supabase.from('collections').select('id, name').eq('user_id', userId).order('created_at');
    return (data ?? []) as Collection[];
  },

  async createCollection(userId: string, name: string): Promise<ActionResult & { collection?: Collection }> {
    const { data, error } = await supabase.from('collections').insert({ user_id: userId, name: name.trim() }).select('id, name').single();
    return error || !data ? fail(error) : { ok: true, collection: data as Collection };
  },

  async deleteCollection(id: string): Promise<ActionResult> {
    const { error } = await supabase.from('collections').delete().eq('id', id);
    return error ? fail(error) : { ok: true };
  },

  async moveToCollection(userId: string, postId: string, collectionId: string | null): Promise<ActionResult> {
    const { error } = await supabase.from('saved_posts').update({ collection_id: collectionId }).eq('user_id', userId).eq('post_id', postId);
    return error ? fail(error) : { ok: true };
  },

  /** Publicaciones que me gustaron (pestaña "Me gusta" de mi perfil). */
  async getLiked(userId: string, cursor?: string): Promise<Post[]> {
    let q = supabase
      .from('post_likes')
      .select('created_at, post:posts(*)')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(PAGE_SIZE * 2);
    if (cursor) q = q.lt('created_at', cursor);
    const { data, error } = await q;
    if (error || !data) return [];
    const rows = (data as unknown as { post: PostRow | null }[]).flatMap((r) => (r.post ? [r.post] : []));
    return hydrate(rows);
  },

  // ----- Comentarios -----
  async getComments(postId: string, before?: string): Promise<(Comment & { author?: Author })[]> {
    let q = supabase
      .from('comments')
      .select('*')
      .eq('post_id', postId)
      .order('created_at', { ascending: false })
      .limit(30);
    if (before) q = q.lt('created_at', before);
    const { data, error } = await q;
    if (error || !data) return [];
    const rows = data as Comment[];
    const ids = [...new Set(rows.map((c) => c.user_id))];
    const { data: people } = await supabase.from('profiles').select(AUTHOR_FIELDS).in('id', ids);
    const authors = new Map((people as Author[] | null)?.map((a) => [a.id, a]));
    return rows.map((c) => ({ ...c, author: authors.get(c.user_id) }));
  },

  async addComment(postId: string, userId: string, content: string): Promise<ActionResult> {
    const { error } = await supabase.from('comments').insert({ post_id: postId, user_id: userId, content: content.trim() });
    return error ? fail(error) : { ok: true };
  },

  async deleteComment(commentId: string): Promise<ActionResult> {
    const { error } = await supabase.from('comments').delete().eq('id', commentId);
    return error ? fail(error) : { ok: true };
  },

  async likeComment(commentId: string, userId: string): Promise<ActionResult> {
    const { error } = await supabase.from('comment_likes').insert({ comment_id: commentId, user_id: userId });
    return error && error.code !== '23505' ? fail(error) : { ok: true };
  },

  async unlikeComment(commentId: string, userId: string): Promise<ActionResult> {
    const { error } = await supabase.from('comment_likes').delete().eq('comment_id', commentId).eq('user_id', userId);
    return error ? fail(error) : { ok: true };
  },
};
