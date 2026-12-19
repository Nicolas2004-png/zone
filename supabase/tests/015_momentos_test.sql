-- =====================================================================
-- ZONE · Prueba de Momentos Únicos (después de la migración 015).
-- Éxito = un "error" que dice:  PRUEBAS OK (todo revertido)
-- =====================================================================
do $$
declare
  a uuid := gen_random_uuid();
  b uuid := gen_random_uuid();
  m1 uuid;
  m2 uuid;
  r text;
  n integer;
begin
  insert into auth.users (id, email, raw_user_meta_data) values
    (a, 'zone_test_a@example.invalid', '{"username":"zt_a"}'),
    (b, 'zone_test_b@example.invalid', '{"username":"zt_b"}');

  perform set_config('request.jwt.claims', json_build_object('sub', a::text, 'role', 'authenticated')::text, true);
  set local role authenticated;

  -- 1) Entradas inválidas
  begin perform public.create_moment('audio'); r := null;
  exception when others then r := 'rechazado'; end;
  if r is distinct from 'rechazado' then raise exception 'FALLO: aceptó un tipo inventado'; end if;

  begin perform public.create_moment('image'); r := null;
  exception when others then r := 'rechazado'; end;
  if r is distinct from 'rechazado' then raise exception 'FALLO: aceptó una foto sin archivo'; end if;

  begin perform public.create_moment('image', b::text || '/foto.jpg'); r := null;
  exception when others then r := 'rechazado'; end;
  if r is distinct from 'rechazado' then raise exception 'FALLO: aceptó un archivo de la carpeta de otra persona'; end if;

  begin perform public.create_moment('text', null, '   ', 'zone'); r := null;
  exception when others then r := 'rechazado'; end;
  if r is distinct from 'rechazado' then raise exception 'FALLO: aceptó texto vacío'; end if;

  begin perform public.create_moment('text', null, 'Hola', 'rojo'); r := null;
  exception when others then r := 'rechazado'; end;
  if r is distinct from 'rechazado' then raise exception 'FALLO: aceptó un fondo inventado'; end if;

  -- 2) Publicar
  m1 := public.create_moment('text', null, 'Mi primer momento', 'zone');
  m2 := public.create_moment('image', a::text || '/abc.jpg', 'Con foto');
  if m1 is null or m2 is null then raise exception 'FALLO: no publicó'; end if;

  -- 3) Las tablas están cerradas
  begin perform count(*) from public.moments; r := null;
  exception when insufficient_privilege then r := 'denegado'; end;
  if r is distinct from 'denegado' then raise exception 'FALLO: pude leer la tabla directamente'; end if;
  begin insert into public.moments (author_id, kind, content, bg) values (a, 'text', 'x', 'zone'); r := null;
  exception when insufficient_privilege then r := 'denegado'; end;
  if r is distinct from 'denegado' then raise exception 'FALLO: pude insertar directamente'; end if;

  -- 4) El autor se ve a sí mismo en la fila, sin "sin ver"
  select unseen_count into n from public.moments_feed() where author_id = a;
  if n is distinct from 0 then raise exception 'FALLO: mis propios momentos cuentan como sin ver'; end if;

  -- 5) B (cuenta pública, no sigue a A): no está en su fila de Inicio, pero sí puede descubrirlo
  perform set_config('request.jwt.claims', json_build_object('sub', b::text, 'role', 'authenticated')::text, true);
  if exists (select 1 from public.moments_feed() where author_id = a) then
    raise exception 'FALLO: apareció en Inicio sin seguirlo';
  end if;
  if not exists (select 1 from public.moments_discover() where author_id = a) then
    raise exception 'FALLO: no aparece en Descubrir';
  end if;
  if (select count(*) from public.author_moments(a)) <> 2 then raise exception 'FALLO: no puede ver momentos de una cuenta pública'; end if;

  -- 6) Ver y reaccionar
  perform public.view_moment(m1);
  perform public.view_moment(m1);   -- repetir no duplica
  begin perform public.react_moment(m1, '💩'); r := null;
  exception when others then r := 'rechazado'; end;
  if r is distinct from 'rechazado' then raise exception 'FALLO: aceptó un emoji no permitido'; end if;
  perform public.react_moment(m1, '🔥');
  perform public.react_moment(m1, '💚');   -- cambia, no suma
  if (select my_reaction from public.author_moments(a) where id = m1) is distinct from '💚' then
    raise exception 'FALLO: la reacción no se guardó o no se cambió';
  end if;

  -- 7) B no puede borrar ni ver los espectadores de A
  if public.delete_moment(m1) is not null then raise exception 'FALLO: borró un momento ajeno'; end if;
  if exists (select 1 from public.moment_viewers(m1)) then raise exception 'FALLO: vio la lista de espectadores de otra persona'; end if;

  -- 8) A ve quién lo vio
  perform set_config('request.jwt.claims', json_build_object('sub', a::text, 'role', 'authenticated')::text, true);
  select count(*) into n from public.moment_viewers(m1);
  if n <> 1 then raise exception 'FALLO: el autor no ve a su espectador (%)', n; end if;
  if (select emoji from public.moment_viewers(m1)) is distinct from '💚' then raise exception 'FALLO: falta la reacción en la lista'; end if;
  if (select view_count from public.author_moments(a) where id = m1) <> 1 then raise exception 'FALLO: conteo de vistas'; end if;
  begin perform public.react_moment(m1, '💚'); r := null;
  exception when others then r := 'rechazado'; end;
  if r is distinct from 'rechazado' then raise exception 'FALLO: pude reaccionar a mi propio momento'; end if;

  -- 9) Cuenta privada: B no ve nada hasta seguirla
  reset role;
  update public.profiles set is_private = true where id = a;
  set local role authenticated;
  perform set_config('request.jwt.claims', json_build_object('sub', b::text, 'role', 'authenticated')::text, true);
  if exists (select 1 from public.author_moments(a)) then raise exception 'FALLO: vio momentos de una cuenta privada sin seguirla'; end if;
  if exists (select 1 from public.moments_discover() where author_id = a) then raise exception 'FALLO: cuenta privada en Descubrir'; end if;
  reset role;
  insert into public.follows (follower_id, following_id) values (b, a);
  set local role authenticated;
  if (select count(*) from public.author_moments(a)) <> 2 then raise exception 'FALLO: seguidor no ve momentos de cuenta privada'; end if;
  if not exists (select 1 from public.moments_feed() where author_id = a and moment_count = 2) then
    raise exception 'FALLO: no aparece en la fila de Inicio siguiendo';
  end if;
  select unseen_count into n from public.moments_feed() where author_id = a;
  if n <> 1 then raise exception 'FALLO: debía quedar 1 sin ver (%)', n; end if;

  -- 10) Bloqueo: B deja de ver todo
  reset role;
  insert into public.blocks (blocker_id, blocked_id) values (a, b);
  set local role authenticated;
  if exists (select 1 from public.author_moments(a)) then raise exception 'FALLO: bloqueado sigue viendo momentos'; end if;

  -- 11) Vencimiento
  reset role;
  delete from public.blocks where blocker_id = a;
  update public.moments set expires_at = now() - interval '1 minute' where id = m2;
  set local role authenticated;
  if (select count(*) from public.author_moments(a)) <> 1 then raise exception 'FALLO: un momento vencido sigue visible'; end if;

  -- 12) Borrar uno propio devuelve la ruta del archivo
  perform set_config('request.jwt.claims', json_build_object('sub', a::text, 'role', 'authenticated')::text, true);
  if public.delete_moment(m1) is not null then raise exception 'FALLO: un momento de texto no tiene archivo'; end if;
  if (select count(*) from public.author_moments(a)) <> 0 then raise exception 'FALLO: no se borró'; end if;

  -- 13) Tope de 20 activos
  for n in 1..20 loop perform public.create_moment('text', null, 'm' || n, 'sky'); end loop;
  begin perform public.create_moment('text', null, 'uno más', 'sky'); r := null;
  exception when others then r := 'rechazado'; end;
  if r is distinct from 'rechazado' then raise exception 'FALLO: no respetó el tope de 20 momentos'; end if;

  raise exception 'PRUEBAS OK (todo revertido)';
end $$;
