-- =====================================================================
-- ZONE · Prueba de la Zona de confort (después de la migración 012).
-- Éxito = un "error" que dice:  PRUEBAS OK (todo revertido)
-- =====================================================================
do $$
declare
  a uuid := gen_random_uuid();   -- autor
  b uuid := gen_random_uuid();   -- otra persona (no sigue a A)
  r text;
  n integer;
begin
  insert into auth.users (id, email, raw_user_meta_data) values
    (a, 'zone_test_a@example.invalid', '{"username":"zt_a"}'),
    (b, 'zone_test_b@example.invalid', '{"username":"zt_b"}');

  perform set_config('request.jwt.claims', json_build_object('sub', a::text, 'role', 'authenticated')::text, true);
  set local role authenticated;

  -- 1) Publicación normal (sin categoría) sigue funcionando
  insert into public.posts (user_id, description, media_type) values (a, 'normal', 'text');

  -- 2) Zona sin declarar originalidad -> rechazada
  begin
    insert into public.posts (user_id, description, media_type, comfort_category) values (a, 'mi idea', 'text', 'ideas');
    r := null;
  exception when check_violation then r := 'rechazado'; end;
  if r is distinct from 'rechazado' then raise exception 'FALLO: se publicó en Zona sin declarar originalidad'; end if;

  -- 3) Categoría inventada -> rechazada
  begin
    insert into public.posts (user_id, description, media_type, comfort_category, comfort_original)
    values (a, 'x', 'text', 'cualquiera', true);
    r := null;
  exception when check_violation then r := 'rechazado'; end;
  if r is distinct from 'rechazado' then raise exception 'FALLO: se aceptó una categoría inventada'; end if;

  -- 4) Dibujo solo con texto -> rechazado (exige foto o video)
  begin
    insert into public.posts (user_id, description, media_type, comfort_category, comfort_original)
    values (a, 'dibujo sin imagen', 'text', 'drawing', true);
    r := null;
  exception when check_violation then r := 'rechazado'; end;
  if r is distinct from 'rechazado' then raise exception 'FALLO: un dibujo se publicó sin imagen'; end if;

  -- 5) Casos válidos: escritura (texto) y dibujo (foto)
  insert into public.posts (user_id, description, media_type, comfort_category, comfort_original)
  values (a, 'un poema mío', 'text', 'writing', true);
  insert into public.posts (user_id, description, media_type, media_path, comfort_category, comfort_original)
  values (a, 'mi dibujo', 'image', a::text || '/dibujo.jpg', 'drawing', true);

  -- 6) La categoría no se puede cambiar después
  begin
    update public.posts set comfort_category = 'other' where user_id = a and comfort_category = 'writing';
    r := null;
  exception when insufficient_privilege then r := 'denegado'; end;
  if r is distinct from 'denegado' then raise exception 'FALLO: pude cambiar la categoría después de publicar'; end if;

  -- 7) Solo seguidores: B (no seguidor) no ve esa obra en Zona
  insert into public.posts (user_id, description, media_type, comfort_category, comfort_original, visibility)
  values (a, 'solo mis seguidores', 'text', 'ideas', true, 'followers');

  reset role;
  perform set_config('request.jwt.claims', json_build_object('sub', b::text, 'role', 'authenticated')::text, true);
  set local role authenticated;
  select count(*) into n from public.posts where comfort_category is not null and user_id = a;
  if n <> 2 then raise exception 'FALLO: B ve % obras de A en Zona (esperadas 2 públicas)', n; end if;

  -- 8) Reporte por copyright
  perform public.create_report('post', (select id from public.posts where description = 'mi dibujo'), 'copyright', 'es de otra persona');
  begin
    perform public.create_report('post', (select id from public.posts where description = 'un poema mío'), 'inventado', null);
    r := null;
  exception when others then r := 'rechazado'; end;
  if r is distinct from 'rechazado' then raise exception 'FALLO: se aceptó un motivo de reporte inventado'; end if;
  reset role;

  select count(*) into n from public.reports where reason = 'copyright';
  if n <> 1 then raise exception 'FALLO: no se guardó el reporte de copyright'; end if;

  raise exception 'PRUEBAS OK (todo revertido)';
end;
$$;
