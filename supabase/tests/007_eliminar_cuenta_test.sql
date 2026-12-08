-- =====================================================================
-- ZONE · Prueba automática de eliminar cuenta
-- Pégala en Supabase → SQL Editor → Run (después de la migración 007).
-- Éxito = un "error" que dice:  PRUEBAS OK (todo revertido)
-- Si dice FALLO: <algo>, mándame ese mensaje.
-- =====================================================================
do $$
declare
  a uuid := gen_random_uuid();   -- se elimina
  b uuid := gen_random_uuid();   -- sigue
  c uuid := gen_random_uuid();   -- sigue
  p uuid;
  grp uuid;
  dm uuid;
  n bigint;
  r text;
  denied boolean;
begin
  insert into auth.users (id, email, raw_user_meta_data) values
    (a, 'zone_test_a@example.invalid', '{"username":"zt_a"}'),
    (b, 'zone_test_b@example.invalid', '{"username":"zt_b"}'),
    (c, 'zone_test_c@example.invalid', '{"username":"zt_c"}');

  -- A: publica, crea un grupo con B y C, abre chat con B, y B la sigue
  perform set_config('request.jwt.claims', json_build_object('sub', a::text, 'role', 'authenticated')::text, true);
  set local role authenticated;
  insert into public.posts (user_id, description, media_type) values (a, 'mi post', 'text') returning id into p;
  grp := public.create_group('Grupo de A', array[b, c]);
  perform public.send_message(grp, 'hola grupo');
  dm := public.start_direct_conversation(b);
  perform public.send_message(dm, 'hola B');

  reset role;
  perform set_config('request.jwt.claims', json_build_object('sub', b::text, 'role', 'authenticated')::text, true);
  set local role authenticated;
  perform public.follow_user(a);
  insert into public.post_likes (post_id, user_id) values (p, b);

  reset role;
  select following_count into n from public.profiles where id = b;
  if n <> 1 then raise exception 'FALLO: preparación incorrecta (B sigue a %)', n; end if;

  -- Un visitante no puede ejecutarla
  set local role anon;
  denied := false;
  begin perform public.delete_my_account();
  exception when insufficient_privilege then denied := true; end;
  if not denied then raise exception 'FALLO: un visitante pudo ejecutar delete_my_account'; end if;
  reset role;

  -- A elimina su cuenta
  perform set_config('request.jwt.claims', json_build_object('sub', a::text, 'role', 'authenticated')::text, true);
  set local role authenticated;
  perform public.delete_my_account();
  reset role;

  if exists (select 1 from auth.users where id = a) then raise exception 'FALLO: el usuario sigue en auth.users'; end if;
  if exists (select 1 from public.profiles where id = a) then raise exception 'FALLO: el perfil sigue existiendo'; end if;
  if exists (select 1 from public.posts where id = p) then raise exception 'FALLO: su publicación sigue existiendo'; end if;
  if exists (select 1 from public.conversations where id = dm) then raise exception 'FALLO: el chat directo debía eliminarse'; end if;

  -- El grupo sigue para B y C, con un nuevo admin y un nuevo creador
  select count(*) into n from public.conversation_participants where conversation_id = grp;
  if n <> 2 then raise exception 'FALLO: el grupo debía conservar 2 miembros y tiene %', n; end if;
  select count(*) into n from public.conversation_participants where conversation_id = grp and role = 'admin';
  if n <> 1 then raise exception 'FALLO: el grupo debía tener 1 admin y tiene %', n; end if;
  if not exists (select 1 from public.conversations where id = grp and created_by in (b, c)) then
    raise exception 'FALLO: el creador del grupo no se reasignó';
  end if;

  -- Los contadores de los demás quedan bien
  select following_count into n from public.profiles where id = b;
  if n <> 0 then raise exception 'FALLO: B debía seguir a 0 y sigue a %', n; end if;

  -- Los demás siguen existiendo
  if (select count(*) from public.profiles where id in (b, c)) <> 2 then raise exception 'FALLO: se borraron perfiles ajenos'; end if;

  raise exception 'PRUEBAS OK (todo revertido)';
end;
$$;
