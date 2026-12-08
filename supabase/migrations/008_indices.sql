-- =====================================================================
-- ZONE · Migración 008 · Índices de rendimiento
-- Pégala en Supabase → SQL Editor → Run (después de la 007).
-- Se puede ejecutar varias veces sin romper nada.
--
-- Un índice es como el índice de un libro: la base de datos encuentra
-- las filas sin leer toda la tabla. Aquí se añaden los que faltaban en
-- columnas que se usan al borrar cuentas/publicaciones (cascadas) y en
-- las políticas de seguridad. Ocupan poco espacio y mantienen la app
-- rápida cuando haya muchos datos (plan gratuito: 500 MB).
-- =====================================================================
create index if not exists comments_user_idx        on public.comments (user_id);
create index if not exists comment_likes_user_idx   on public.comment_likes (user_id);
create index if not exists notifications_sender_idx on public.notifications (sender_id);
create index if not exists messages_sender_idx      on public.messages (sender_id);
create index if not exists messages_post_idx        on public.messages (shared_post_id) where shared_post_id is not null;
create index if not exists messages_reply_idx       on public.messages (reply_to_id)    where reply_to_id is not null;
create index if not exists conversations_creator_idx on public.conversations (created_by);
create index if not exists saved_posts_post_idx     on public.saved_posts (post_id);
create index if not exists follow_requests_from_idx on public.follow_requests (from_id);
create index if not exists blocks_blocker_idx       on public.blocks (blocker_id);

-- Estadísticas al día para que el planificador elija bien
analyze;
