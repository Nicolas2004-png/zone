-- =====================================================================
-- ZONE · Prueba de retos (después de la migración 019).
-- Éxito = un "error" que dice:  PRUEBAS OK (todo revertido)
-- =====================================================================
do $$
declare
  a uuid := gen_random_uuid();   -- administrador
  b uuid := gen_random_uuid();   -- participa
  ch uuid;
  r text;
  n integer;
begin
  insert into auth.users (id, email, raw_user_meta_data) values
    (a, 'zone_test_a@example.invalid', '{"username":"zt_a"}'),
    (b, 'zone_test_b@example.invalid', '{"username":"zt_b"}');
  insert into public.admins (user_id) values (a);

  -- 1) Una persona común no puede crear retos
  perform set_config('request.jwt.claims', json_build_object('sub', b::text, 'role', 'authenticated')::text, true);
  set local role authenticated;
  begin perform public.admin_create_challenge('Reto falso', '', null, 3, false); r := null;
  exception when others then r := sqlerrm; end;
  if r is distinct from 'zone_forbidden' then raise exception 'FALLO: una persona común creó un reto (%)', r; end if;
  begin insert into public.challenges (title, ends_at) values ('Directo', now() + interval '1 day'); r := null;
  exception when insufficient_privilege then r := 'denegado'; end;
  if r is distinct from 'denegado' then raise exception 'FALLO: pude escribir en challenges directamente'; end if;

  -- 2) El administrador crea uno (sin avisar a todos); solo puede haber uno activo
  perform set_config('request.jwt.claims', json_build_object('sub', a::text, 'role', 'authenticated')::text, true);
  ch := public.admin_create_challenge('Dibujo de la semana', 'Dibuja tu rincón favorito', 'drawing', 7, false);
  begin perform public.admin_create_challenge('Otro', '', null, 3, false); r := null;
  exception when others then r := sqlerrm; end;
  if r is distinct from 'zone_challenge_exists' then raise exception 'FALLO: permitió dos retos activos (%)', r; end if;
  begin perform public.admin_create_challenge('Largo', '', null, 99, false); r := null;
  exception when others then r := sqlerrm; end;

  -- 3) Todos ven el reto activo
  perform set_config('request.jwt.claims', json_build_object('sub', b::text, 'role', 'authenticated')::text, true);
  if (select id from public.active_challenge()) is distinct from ch then raise exception 'FALLO: no se ve el reto activo'; end if;
  if (select joined from public.active_challenge()) then raise exception 'FALLO: figura como participante sin haber publicado'; end if;

  -- 4) Participar: categoría correcta sí, incorrecta no, sin Zona no
  begin insert into public.posts (user_id, description, media_type, challenge_id) values (b, 'x', 'text', ch); r := null;
  exception when others then r := sqlerrm; end;
  if r is distinct from 'zone_challenge_needs_zone' then raise exception 'FALLO: aceptó participar fuera de la Zona (%)', r; end if;

  begin insert into public.posts (user_id, description, media_type, comfort_category, comfort_original, challenge_id)
        values (b, 'poema', 'text', 'writing', true, ch); r := null;
  exception when others then r := sqlerrm; end;
  if r is distinct from 'zone_challenge_category' then raise exception 'FALLO: aceptó otra categoría (%)', r; end if;

  insert into public.posts (user_id, description, media_type, media_path, comfort_category, comfort_original, challenge_id)
    values (b, 'mi dibujo', 'image', b::text || '/dibujo.jpg', 'drawing', true, ch);
  select entries into n from public.active_challenge();
  if n <> 1 then raise exception 'FALLO: conteo de obras (%)', n; end if;
  if not (select joined from public.active_challenge()) then raise exception 'FALLO: no figura como participante'; end if;

  -- 5) Reto terminado: ya no se puede participar ni aparece como activo
  perform set_config('request.jwt.claims', json_build_object('sub', a::text, 'role', 'authenticated')::text, true);
  perform public.admin_end_challenge(ch);
  perform set_config('request.jwt.claims', json_build_object('sub', b::text, 'role', 'authenticated')::text, true);
  if exists (select 1 from public.active_challenge()) then raise exception 'FALLO: el reto terminado sigue activo'; end if;
  begin insert into public.posts (user_id, description, media_type, media_path, comfort_category, comfort_original, challenge_id)
        values (b, 'tarde', 'image', b::text || '/tarde.jpg', 'drawing', true, ch); r := null;
  exception when others then r := sqlerrm; end;
  if r is distinct from 'zone_challenge_closed' then raise exception 'FALLO: aceptó participar en un reto cerrado (%)', r; end if;

  raise exception 'PRUEBAS OK (todo revertido)';
end $$;
