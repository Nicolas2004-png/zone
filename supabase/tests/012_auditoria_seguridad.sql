-- =====================================================================
-- ZONE · Auditoría de seguridad de la base de datos EN VIVO (solo lee, no cambia nada)
-- Pégala en Supabase → SQL Editor → Run, después de ejecutar las migraciones 001 a 011.
-- Éxito = un "error" que dice:  AUDITORIA OK
-- Si dice  AUDITORIA CON PROBLEMAS:  seguido de una lista, mándame esa lista.
-- =====================================================================
do $$
declare
  p text := '';
  r record;
  n int;
begin
  -- 1. Todas las tablas de la app tienen RLS (reglas de acceso por fila)
  for r in
    select c.relname from pg_class c join pg_namespace ns on ns.oid = c.relnamespace
     where ns.nspname = 'public' and c.relkind = 'r' and not c.relrowsecurity
  loop p := p || E'\n- Tabla SIN reglas RLS: ' || r.relname; end loop;

  -- 2. Un visitante sin sesión (anon) no tiene acceso a ninguna tabla
  for r in
    select distinct table_name from information_schema.role_table_grants
     where grantee = 'anon' and table_schema = 'public'
  loop p := p || E'\n- El visitante (anon) tiene permisos sobre la tabla: ' || r.table_name; end loop;

  -- 3. Un visitante solo puede ejecutar is_username_available (se usa al registrarse)
  for r in
    select pr.proname from pg_proc pr join pg_namespace ns on ns.oid = pr.pronamespace
     where ns.nspname = 'public' and pr.prorettype <> 'trigger'::regtype
       and has_function_privilege('anon', pr.oid, 'EXECUTE')
       and pr.proname <> 'is_username_available'
  loop p := p || E'\n- El visitante (anon) puede ejecutar la función: ' || r.proname; end loop;

  -- 4. Funciones SECURITY DEFINER siempre con search_path fijo
  for r in
    select pr.proname from pg_proc pr join pg_namespace ns on ns.oid = pr.pronamespace
     where ns.nspname = 'public' and pr.prosecdef
       and not exists (select 1 from unnest(coalesce(pr.proconfig, '{}')) cfg where cfg like 'search_path=%')
  loop p := p || E'\n- Función SECURITY DEFINER sin search_path: ' || r.proname; end loop;

  -- 5. La app NO puede escribir directamente en tablas que solo se tocan por funciones del servidor
  for r in
    select t.tbl, t.priv from (values
      ('messages','INSERT'), ('messages','UPDATE'), ('messages','DELETE'),
      ('conversations','INSERT'), ('conversations','UPDATE'), ('conversations','DELETE'),
      ('conversation_participants','INSERT'), ('conversation_participants','DELETE'),
      ('notifications','INSERT'),
      ('reports','INSERT'), ('reports','UPDATE'), ('reports','DELETE'),
      ('follows','INSERT'), ('follows','UPDATE'), ('follows','DELETE'),
      ('follow_requests','INSERT'), ('follow_requests','UPDATE'), ('follow_requests','DELETE'),
      ('blocks','INSERT'), ('blocks','UPDATE'), ('blocks','DELETE'),
      ('profiles','INSERT'), ('profiles','DELETE'),
      ('user_settings','INSERT'), ('user_settings','DELETE')
    ) as t(tbl, priv)
    where has_table_privilege('authenticated', 'public.' || t.tbl, t.priv)
  loop p := p || E'\n- Un usuario puede hacer ' || r.priv || ' directo en ' || r.tbl; end loop;

  -- 6. Columnas protegidas: nadie puede cambiarse la insignia, contadores ni la presencia a mano
  for r in
    select c.col from (values ('is_verified'), ('followers_count'), ('following_count'), ('posts_count'), ('is_online'), ('last_seen')) as c(col)
    where exists (select 1 from information_schema.columns
                   where table_schema = 'public' and table_name = 'profiles' and column_name = c.col)
      and has_column_privilege('authenticated', 'public.profiles', c.col, 'UPDATE')
  loop p := p || E'\n- Un usuario puede editar a mano profiles.' || r.col; end loop;

  -- 7. Almacenamiento: buckets con límites y el del chat privado
  select count(*) into n from storage.buckets where id in ('avatars', 'posts', 'chat');
  if n < 3 then p := p || E'\n- Faltan buckets de almacenamiento (se esperan avatars, posts y chat)'; end if;
  if exists (select 1 from storage.buckets where id = 'chat' and public) then
    p := p || E'\n- El bucket chat es PÚBLICO (debe ser privado)';
  end if;
  for r in
    select id from storage.buckets
     where id in ('avatars', 'posts', 'chat') and (file_size_limit is null or allowed_mime_types is null)
  loop p := p || E'\n- El bucket ' || r.id || ' no tiene límite de tamaño o tipos de archivo'; end loop;
  select count(*) into n from pg_policies where schemaname = 'storage' and tablename = 'objects' and policyname like 'zone_chat_%';
  if n < 3 then p := p || E'\n- Faltan reglas del bucket chat (se esperan 3)'; end if;

  -- 8. Triggers clave presentes
  for r in
    select t.nm from (values ('on_auth_user_created'), ('notify_follow'), ('notify_message'), ('participants_sync_receipt')) as t(nm)
    where not exists (select 1 from pg_trigger g where g.tgname = t.nm and not g.tgisinternal)
  loop p := p || E'\n- Falta el trigger: ' || r.nm; end loop;

  if p = '' then
    raise exception 'AUDITORIA OK (tablas con RLS, sin acceso anónimo, funciones fijadas, escrituras protegidas, almacenamiento correcto)';
  else
    raise exception E'AUDITORIA CON PROBLEMAS:%', p;
  end if;
end;
$$;
