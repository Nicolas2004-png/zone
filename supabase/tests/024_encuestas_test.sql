-- =====================================================================
-- ZONE · Prueba de encuestas (después de la migración 024).
-- Éxito = un "error" que dice:  PRUEBAS OK (todo revertido)
-- =====================================================================
do $$
declare
  a uuid := gen_random_uuid();   -- autor
  b uuid := gen_random_uuid();   -- vota
  c uuid := gen_random_uuid();   -- no sigue al autor
  pid uuid; pid2 uuid; o1 uuid; o2 uuid; o3 uuid;
  r text; n bigint;
begin
  insert into auth.users (id, email, raw_user_meta_data) values
    (a, 'zone_test_a@example.invalid', '{"username":"zt_a"}'),
    (b, 'zone_test_b@example.invalid', '{"username":"zt_b"}'),
    (c, 'zone_test_c@example.invalid', '{"username":"zt_c"}');

  perform set_config('request.jwt.claims', json_build_object('sub', a::text, 'role', 'authenticated')::text, true);
  set local role authenticated;

  -- 1) Validaciones al crear
  begin perform public.create_poll_post('¿Té o café?', array['Té'], 3); r := null; exception when others then r := sqlerrm; end;
  if r is distinct from 'zone_poll_options' then raise exception 'FALLO: aceptó 1 opción (%)', r; end if;
  begin perform public.create_poll_post('¿Té o café?', array['Té','té'], 3); r := null; exception when others then r := sqlerrm; end;
  if r is distinct from 'zone_poll_duplicates' then raise exception 'FALLO: aceptó opciones repetidas (%)', r; end if;
  begin perform public.create_poll_post('¿Té o café?', array['Té','Café'], 5); r := null; exception when others then r := sqlerrm; end;
  if r is distinct from 'zone_poll_days' then raise exception 'FALLO: aceptó 5 días (%)', r; end if;
  begin perform public.create_poll_post('  ', array['Té','Café'], 3); r := null; exception when others then r := sqlerrm; end;
  if r is distinct from 'zone_poll_question' then raise exception 'FALLO: aceptó pregunta vacía (%)', r; end if;

  -- 2) Crear una buena (pública) y otra solo para seguidores
  pid  := public.create_poll_post('¿Té o café?', array['Té','Café'], 3);
  pid2 := public.create_poll_post('Solo seguidores', array['Sí','No'], 1, 'followers');
  if not (select is_poll from public.posts where id = pid) then raise exception 'FALLO: no quedó marcada como encuesta'; end if;
  if (select count(*) from public.polls_for_posts(array[pid])) <> 2 then raise exception 'FALLO: faltan opciones'; end if;
  reset role;
  select id into o1 from public.poll_options where post_id = pid and position = 0;
  select id into o2 from public.poll_options where post_id = pid and position = 1;

  -- 3) Otra persona vota: antes de votar no ve resultados; después sí; no puede votar dos veces
  perform set_config('request.jwt.claims', json_build_object('sub', b::text, 'role', 'authenticated')::text, true);
  set local role authenticated;
  if (select votes from public.polls_for_posts(array[pid]) limit 1) is not null then raise exception 'FALLO: ve resultados antes de votar'; end if;
  perform public.vote_poll(pid, o1);
  select votes into n from public.polls_for_posts(array[pid]) where option_id = o1;
  if n <> 1 then raise exception 'FALLO: el voto no cuenta (%)', n; end if;
  if (select my_option from public.polls_for_posts(array[pid]) limit 1) <> o1 then raise exception 'FALLO: no recuerda mi voto'; end if;
  begin perform public.vote_poll(pid, o2); r := null; exception when others then r := sqlerrm; end;
  if r is distinct from 'zone_already_voted' then raise exception 'FALLO: votó dos veces (%)', r; end if;
  begin insert into public.poll_votes (post_id, user_id, option_id) values (pid, b, o2); r := null;
  exception when insufficient_privilege then r := 'denegado'; end;
  if r is distinct from 'denegado' then raise exception 'FALLO: escribió votos directamente'; end if;

  -- 4) Quien no puede ver la publicación (solo seguidores) no puede votar ni ver opciones
  perform set_config('request.jwt.claims', json_build_object('sub', c::text, 'role', 'authenticated')::text, true);
  if (select count(*) from public.polls_for_posts(array[pid2])) <> 0 then raise exception 'FALLO: ve una encuesta privada'; end if;
  reset role;
  select id into o3 from public.poll_options where post_id = pid2 limit 1;
  perform set_config('request.jwt.claims', json_build_object('sub', c::text, 'role', 'authenticated')::text, true);
  set local role authenticated;
  begin perform public.vote_poll(pid2, o3); r := null;
  exception when others then r := sqlerrm; end;
  if r is distinct from 'zone_forbidden' then raise exception 'FALLO: votó en una encuesta privada (%)', r; end if;

  -- 5) Encuesta terminada: no se vota y todos ven los resultados
  reset role;
  update public.posts set poll_ends_at = now() - interval '1 minute' where id = pid;
  perform set_config('request.jwt.claims', json_build_object('sub', c::text, 'role', 'authenticated')::text, true);
  set local role authenticated;
  begin perform public.vote_poll(pid, o2); r := null; exception when others then r := sqlerrm; end;
  if r is distinct from 'zone_poll_closed' then raise exception 'FALLO: votó en una encuesta cerrada (%)', r; end if;
  select votes into n from public.polls_for_posts(array[pid]) where option_id = o1;
  if n is distinct from 1 then raise exception 'FALLO: no se ven resultados al terminar (%)', n; end if;

  reset role;
  raise exception 'PRUEBAS OK (todo revertido)';
end $$;
