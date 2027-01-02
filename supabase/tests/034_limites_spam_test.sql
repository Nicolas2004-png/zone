-- Prueba de límites contra spam (después de la migración 034). Éxito = "error": PRUEBAS OK (todo revertido)
do $$
declare a uuid := gen_random_uuid(); b uuid := gen_random_uuid(); p uuid; e text; i int;
begin
  insert into auth.users (id, email, raw_user_meta_data) values
    (a, 'zone_test_a@example.invalid', '{"username":"zt_spam_a"}'),
    (b, 'zone_test_b@example.invalid', '{"username":"zt_spam_b"}');

  -- Publicaciones: 20 por hora
  for i in 1..20 loop
    insert into public.posts (user_id, description, media_type, visibility) values (a, 'p' || i, 'text', 'public') returning id into p;
  end loop;
  begin
    insert into public.posts (user_id, description, media_type, visibility) values (a, 'una más', 'text', 'public'); e := null;
  exception when others then e := sqlerrm; end;
  if e is distinct from 'zone_rate_limit' then raise exception 'FALLO: no frenó la publicación 21 (%)', e; end if;

  -- Otra persona no se ve afectada
  insert into public.posts (user_id, description, media_type, visibility) values (b, 'normal', 'text', 'public') returning id into p;

  -- Comentarios: 30 cada 10 minutos
  for i in 1..30 loop insert into public.comments (post_id, user_id, content) values (p, a, 'c' || i); end loop;
  begin insert into public.comments (post_id, user_id, content) values (p, a, 'uno más'); e := null;
  exception when others then e := sqlerrm; end;
  if e is distinct from 'zone_rate_limit' then raise exception 'FALLO: no frenó el comentario 31 (%)', e; end if;

  raise exception 'PRUEBAS OK (todo revertido)';
end $$;
