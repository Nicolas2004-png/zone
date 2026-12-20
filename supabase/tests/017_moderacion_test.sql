-- =====================================================================
-- ZONE · Prueba de moderación (después de la migración 017).
-- Éxito = un "error" que dice:  PRUEBAS OK (todo revertido)
-- =====================================================================
do $$
declare
  a uuid := gen_random_uuid();   -- autora del contenido
  b uuid := gen_random_uuid();   -- reporta
  m uuid := gen_random_uuid();   -- administrador
  po uuid;
  rep uuid;
  vr uuid;
  r text;
  n integer;
begin
  insert into auth.users (id, email, raw_user_meta_data) values
    (a, 'zone_test_a@example.invalid', '{"username":"zt_a"}'),
    (b, 'zone_test_b@example.invalid', '{"username":"zt_b"}'),
    (m, 'zone_test_m@example.invalid', '{"username":"zt_m"}');
  insert into public.posts (user_id, description, media_type) values (a, 'publicación de prueba', 'text') returning id into po;

  -- B reporta la publicación
  perform set_config('request.jwt.claims', json_build_object('sub', b::text, 'role', 'authenticated')::text, true);
  set local role authenticated;
  perform public.create_report('post', po, 'spam', 'prueba');

  -- 1) Nadie sin ser administrador puede usar el panel
  if public.am_i_admin() then raise exception 'FALLO: B no debería ser administrador'; end if;
  begin perform count(*) from public.admin_reports(); r := null;
  exception when others then r := sqlerrm; end;
  if r is distinct from 'zone_forbidden' then raise exception 'FALLO: un usuario normal pudo ver los reportes (%)', r; end if;
  begin perform public.admin_resolve_report(gen_random_uuid(), 'remove'); r := null;
  exception when others then r := sqlerrm; end;
  if r is distinct from 'zone_forbidden' then raise exception 'FALLO: un usuario normal pudo resolver reportes (%)', r; end if;
  begin insert into public.admins (user_id) values (b); r := null;
  exception when insufficient_privilege then r := 'denegado'; end;
  if r is distinct from 'denegado' then raise exception 'FALLO: pude hacerme administrador'; end if;

  -- 2) El administrador ve el reporte
  reset role;
  insert into public.admins (user_id) values (m);
  perform set_config('request.jwt.claims', json_build_object('sub', m::text, 'role', 'authenticated')::text, true);
  set local role authenticated;
  if not public.am_i_admin() then raise exception 'FALLO: M debería ser administrador'; end if;
  select count(*) into n from public.admin_reports() where target_id = po and still_exists;
  if n <> 1 then raise exception 'FALLO: el administrador no ve el reporte (%)', n; end if;
  select id into rep from public.admin_reports() where target_id = po;

  -- 3) Descartar (el contenido sigue)
  perform public.admin_resolve_report(rep, 'dismiss', 'sin infracción');
  reset role;
  if not exists (select 1 from public.posts where id = po) then raise exception 'FALLO: descartar borró la publicación'; end if;
  if (select status from public.reports where id = rep) <> 'reviewed' then raise exception 'FALLO: estado tras descartar'; end if;

  -- 4) Nuevo reporte y eliminación del contenido
  update public.reports set status = 'pending' where id = rep;
  set local role authenticated;
  perform public.admin_resolve_report(rep, 'remove', 'spam confirmado');
  reset role;
  if exists (select 1 from public.posts where id = po) then raise exception 'FALLO: no eliminó la publicación'; end if;
  if (select status from public.reports where target_id = po limit 1) is not null
     and exists (select 1 from public.reports where target_id = po and status = 'pending') then
    raise exception 'FALLO: quedó un reporte pendiente';
  end if;

  -- 5) Un usuario no se elimina desde aquí
  insert into public.reports (reporter_id, target_type, target_id, reported_user_id, reason)
    values (b, 'user', a, a, 'spam') returning id into rep;
  set local role authenticated;
  begin perform public.admin_resolve_report(rep, 'remove'); r := null;
  exception when others then r := sqlerrm; end;
  if r is distinct from 'zone_cannot_remove' then raise exception 'FALLO: intentó eliminar a un usuario (%)', r; end if;

  -- 6) Verificaciones
  reset role;
  insert into public.verification_requests (user_id, category, links, reason)
    values (a, 'creator', array['https://instagram.com/a'], 'Creadora de contenido de prueba') returning id into vr;
  set local role authenticated;
  if (select count(*) from public.admin_verifications() where id = vr) <> 1 then raise exception 'FALLO: no aparece la solicitud'; end if;
  perform public.admin_review_verification(vr, true, null);
  reset role;
  if not (select is_verified from public.profiles where id = a) then raise exception 'FALLO: no se verificó la cuenta'; end if;

  raise exception 'PRUEBAS OK (todo revertido)';
end $$;
