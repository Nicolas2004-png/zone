-- Uso de espacio para el panel de administración (para no pasarse del límite gratis de Supabase).
create or replace function public.admin_usage()
returns table (db_bytes bigint, storage_bytes bigint, storage_files bigint, users_count bigint, posts_count bigint, messages_count bigint)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.am_i_admin() then raise exception 'zone_forbidden'; end if;
  return query
  select pg_database_size(current_database())::bigint,
         coalesce((select sum((o.metadata ->> 'size')::bigint) from storage.objects o), 0)::bigint,
         (select count(*) from storage.objects)::bigint,
         (select count(*) from public.profiles)::bigint,
         (select count(*) from public.posts)::bigint,
         (select count(*) from public.messages)::bigint;
end $$;
revoke all on function public.admin_usage() from public, anon;
grant execute on function public.admin_usage() to authenticated;
