-- =====================================================================
-- ZONE · Prueba de verificación (después de la migración 013).
-- Éxito = un "error" que dice:  PRUEBAS OK (todo revertido)
-- =====================================================================
do $$
declare
  a uuid := gen_random_uuid();
  b uuid := gen_random_uuid();
  req uuid;
  req_b uuid;
  r text;
  n integer;
  v boolean;
begin
  insert into auth.users (id, email, raw_user_meta_data) values
    (a, 'zone_test_a@example.invalid', '{"username":"zt_a"}'),
    (b, 'zone_test_b@example.invalid', '{"username":"zt_b"}');

  perform set_config('request.jwt.claims', json_build_object('sub', a::text, 'role', 'authenticated')::text, true);
  set local role authenticated;

  -- 1) Entradas inválidas
  begin perform public.request_verification('creator', array['http://inseguro.com/yo'], 'Soy creador de contenido real'); r := null;
  exception when others then r := 'rechazado'; end;
  if r is distinct from 'rechazado' then raise exception 'FALLO: aceptó un enlace sin https'; end if;

  begin perform public.request_verification('creator', array[]::text[], 'Soy creador de contenido real'); r := null;
  exception when others then r := 'rechazado'; end;
  if r is distinct from 'rechazado' then raise exception 'FALLO: aceptó una solicitud sin enlaces'; end if;

  begin perform public.request_verification('creator', array['https://instagram.com/yo'], 'corto'); r := null;
  exception when others then r := 'rechazado'; end;
  if r is distinct from 'rechazado' then raise exception 'FALLO: aceptó un motivo demasiado corto'; end if;

  begin perform public.request_verification('inventada', array['https://instagram.com/yo'], 'Soy creador de contenido real'); r := null;
  exception when others then r := 'rechazado'; end;
  if r is distinct from 'rechazado' then raise exception 'FALLO: aceptó una categoría inventada'; end if;

  -- 2) Solicitud válida (con espacios y repetidos en los enlaces)
  perform public.request_verification('creator', array[' https://instagram.com/yo ', 'https://instagram.com/yo', 'https://tiktok.com/@yo'], 'Soy creador de contenido real');
  select id into req from public.verification_requests where user_id = a;
  if req is null then raise exception 'FALLO: no se creó la solicitud'; end if;
  if (select cardinality(links) from public.verification_requests where id = req) <> 2 then
    raise exception 'FALLO: no limpió los enlaces repetidos';
  end if;

  -- 3) No dos pendientes
  begin perform public.request_verification('creator', array['https://youtube.com/yo'], 'Otra solicitud de prueba'); r := null;
  exception when others then r := 'rechazado'; end;
  if r is distinct from 'rechazado' then raise exception 'FALLO: permitió dos solicitudes pendientes'; end if;

  -- 4) No se puede escribir la tabla directamente ni auto-verificarse
  begin insert into public.verification_requests (user_id, category, links, reason, status)
        values (a, 'actor', array['https://x.com/yo'], 'Intento directo de insertar', 'approved'); r := null;
  exception when insufficient_privilege then r := 'denegado'; end;
  if r is distinct from 'denegado' then raise exception 'FALLO: pude insertar directamente en solicitudes'; end if;

  begin update public.verification_requests set status = 'approved' where id = req; r := null;
  exception when insufficient_privilege then r := 'denegado'; end;
  if r is distinct from 'denegado' then raise exception 'FALLO: pude aprobarme a mí mismo'; end if;

  begin update public.profiles set is_verified = true where id = a; r := null;
  exception when insufficient_privilege then r := 'denegado'; end;
  if r is distinct from 'denegado' then raise exception 'FALLO: pude marcarme como verificado'; end if;

  -- 5) Una persona cualquiera no puede aprobar
  begin perform public.review_verification(req, true, null); r := null;
  exception when insufficient_privilege then r := 'denegado'; end;
  if r is distinct from 'denegado' then raise exception 'FALLO: una cuenta de la app pudo llamar a review_verification'; end if;

  -- 6) B no ve la solicitud de A
  reset role;
  perform set_config('request.jwt.claims', json_build_object('sub', b::text, 'role', 'authenticated')::text, true);
  set local role authenticated;
  select count(*) into n from public.verification_requests;
  if n <> 0 then raise exception 'FALLO: B ve % solicitudes ajenas', n; end if;
  perform public.request_verification('actor', array['https://imdb.com/name/nm0000000'], 'Soy actor, mi perfil está en IMDb');
  reset role;
  select id into req_b from public.verification_requests where user_id = b;

  -- 7) La administradora aprueba a A
  perform public.review_verification(req, true, null);
  select is_verified into v from public.profiles where id = a;
  if not v then raise exception 'FALLO: aprobar no marcó la cuenta como verificada'; end if;
  select count(*) into n from public.notifications where recipient_id = a and type = 'verified' and sender_id is null;
  if n <> 1 then raise exception 'FALLO: A no recibió la notificación de aprobación'; end if;

  -- 8) Resolver dos veces falla
  begin perform public.review_verification(req, false, null); r := null;
  exception when others then r := 'rechazado'; end;
  if r is distinct from 'rechazado' then raise exception 'FALLO: se pudo resolver dos veces'; end if;

  -- 9) A ya verificada no puede volver a pedir
  perform set_config('request.jwt.claims', json_build_object('sub', a::text, 'role', 'authenticated')::text, true);
  set local role authenticated;
  begin perform public.request_verification('creator', array['https://youtube.com/yo'], 'Ya estoy verificada, otra vez'); r := null;
  exception when others then r := 'rechazado'; end;
  if r is distinct from 'rechazado' then raise exception 'FALLO: una cuenta verificada pudo volver a pedir'; end if;
  reset role;

  -- 10) Rechazo de B: aviso + espera de 30 días
  perform public.review_verification(req_b, false, 'No pudimos confirmar tu identidad');
  select count(*) into n from public.notifications where recipient_id = b and type = 'verification_rejected' and sender_id is null;
  if n <> 1 then raise exception 'FALLO: B no recibió la notificación de rechazo'; end if;
  perform set_config('request.jwt.claims', json_build_object('sub', b::text, 'role', 'authenticated')::text, true);
  set local role authenticated;
  begin perform public.request_verification('actor', array['https://imdb.com/name/nm0000000'], 'Pido de nuevo enseguida'); r := null;
  exception when others then r := 'rechazado'; end;
  if r is distinct from 'rechazado' then raise exception 'FALLO: B pudo volver a pedir antes de 30 días'; end if;
  select count(*) into n from public.verification_requests where status = 'rejected' and review_note is not null;
  if n <> 1 then raise exception 'FALLO: B no ve el motivo del rechazo'; end if;
  reset role;

  -- 11) Las notificaciones normales siguen exigiendo remitente
  begin insert into public.notifications (recipient_id, sender_id, type) values (a, null, 'like'); r := null;
  exception when check_violation then r := 'rechazado'; end;
  if r is distinct from 'rechazado' then raise exception 'FALLO: una notificación normal aceptó remitente vacío'; end if;

  raise exception 'PRUEBAS OK (todo revertido)';
end;
$$;
