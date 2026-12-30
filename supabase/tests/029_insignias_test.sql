-- Prueba de insignias (después de la migración 029). Éxito = "error": PRUEBAS OK (todo revertido)
do $$
declare
  a uuid := gen_random_uuid(); b uuid := gen_random_uuid();
  c1 uuid; c2 uuid; j bigint; l bigint;
begin
  insert into auth.users (id, email, raw_user_meta_data) values
    (a, 'zone_test_a@example.invalid', '{"username":"zt_ins_a"}'),
    (b, 'zone_test_b@example.invalid', '{"username":"zt_ins_b"}');
  insert into public.challenges (title, description, starts_at, ends_at) values ('Reto 1', 'x', now() - interval '3 days', now() - interval '2 days') returning id into c1;
  insert into public.challenges (title, description, starts_at, ends_at) values ('Reto 2', 'x', now() - interval '2 days', now() + interval '1 day') returning id into c2;
  alter table public.posts disable trigger user;
  insert into public.posts (user_id, description, media_type, visibility, challenge_id, likes_count) values
    (a, 'obra 1', 'text', 'public', c1, 4),
    (a, 'obra 1b', 'text', 'public', c1, 12),
    (a, 'obra 2', 'text', 'public', c2, 3),
    (a, 'solo seguidores', 'text', 'followers', c2, 99);

  perform set_config('request.jwt.claims', json_build_object('sub', b::text, 'role', 'authenticated')::text, true);
  set local role authenticated;
  select joined, best_likes into j, l from public.challenge_stats(a);
  if j <> 2 then raise exception 'FALLO: debía contar 2 retos (%)', j; end if;
  if l <> 12 then raise exception 'FALLO: la mejor obra visible tenía 12 (%), no cuenta la de solo seguidores', l; end if;

  perform set_config('request.jwt.claims', json_build_object('sub', a::text, 'role', 'authenticated')::text, true);
  select best_likes into l from public.challenge_stats(a);
  if l <> 99 then raise exception 'FALLO: el dueño ve sus propias obras (%)', l; end if;

  reset role;
  raise exception 'PRUEBAS OK (todo revertido)';
end $$;
