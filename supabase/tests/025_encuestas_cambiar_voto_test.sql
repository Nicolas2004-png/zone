-- Prueba: cambiar y quitar el voto. Éxito = el "error" final 'PRUEBAS OK (todo revertido)'.
do $$
declare
  a uuid := gen_random_uuid(); b uuid := gen_random_uuid();
  pid uuid; o1 uuid; o2 uuid; n bigint; m uuid;
begin
  insert into auth.users (id, email, raw_user_meta_data) values
    (a, a||'@t.test', '{}'::jsonb), (b, b||'@t.test', '{}'::jsonb);
  perform set_config('request.jwt.claims', json_build_object('sub', a::text, 'role', 'authenticated')::text, true);
  set local role authenticated;
  pid := public.create_poll_post('¿Té o café?', array['Té','Café'], 3, 'public', true, null);
  reset role;
  select id into o1 from public.poll_options where post_id = pid and position = 0;
  select id into o2 from public.poll_options where post_id = pid and position = 1;
  perform set_config('request.jwt.claims', json_build_object('sub', b::text, 'role', 'authenticated')::text, true);
  set local role authenticated;
  perform public.vote_poll(pid, o1);
  perform public.vote_poll(pid, o2);
  select my_option into m from public.polls_for_posts(array[pid]) limit 1;
  if m is distinct from o2 then raise exception 'FALLO: no cambió el voto'; end if;
  select votes into n from public.polls_for_posts(array[pid]) where option_id = o1;
  if n <> 0 then raise exception 'FALLO: el voto viejo sigue contando (%)', n; end if;
  perform public.vote_poll(pid, o2);
  select my_option into m from public.polls_for_posts(array[pid]) limit 1;
  if m is not null then raise exception 'FALLO: no quitó el voto'; end if;
  perform public.vote_poll(pid, o1);
  select my_option into m from public.polls_for_posts(array[pid]) limit 1;
  if m is distinct from o1 then raise exception 'FALLO: no pudo votar de nuevo'; end if;
  reset role;
  raise exception 'PRUEBAS OK (todo revertido)';
end $$;
