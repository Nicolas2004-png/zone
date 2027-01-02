-- Prueba de comentarios (después de la migración 033). Éxito = "error": PRUEBAS OK (todo revertido)
do $$
declare a uuid := gen_random_uuid(); b uuid := gen_random_uuid(); e text; n int; fid uuid;
begin
  insert into auth.users (id, email, raw_user_meta_data) values
    (a, 'zone_test_a@example.invalid', '{"username":"zt_com_a"}'),
    (b, 'zone_test_b@example.invalid', '{"username":"zt_com_b"}');
  insert into public.admins (user_id) values (b);

  perform set_config('request.jwt.claims', json_build_object('sub', a::text, 'role', 'authenticated')::text, true);
  set local role authenticated;
  begin perform public.send_feedback('Otro', 'corto', '1.5'); e := null; exception when others then e := sqlerrm; end;
  if e is distinct from 'zone_feedback_short' then raise exception 'FALLO: aceptó un mensaje muy corto (%)', e; end if;
  for i in 1..5 loop perform public.send_feedback('Error de la app', 'Se cierra al abrir el chat ' || i, '1.5.0'); end loop;
  begin perform public.send_feedback('Otro', 'este ya es el sexto del día', '1.5.0'); e := null; exception when others then e := sqlerrm; end;
  if e is distinct from 'zone_feedback_limit' then raise exception 'FALLO: no frenó el sexto (%)', e; end if;
  begin perform 1 from public.feedback limit 1; e := 'leyó'; exception when insufficient_privilege then e := null; end;
  if e is not null then raise exception 'FALLO: leyó la tabla directamente'; end if;
  begin perform * from public.admin_feedback(); e := null; exception when others then e := sqlerrm; end;
  if e is distinct from 'zone_forbidden' then raise exception 'FALLO: un usuario normal vio la bandeja (%)', e; end if;

  perform set_config('request.jwt.claims', json_build_object('sub', b::text, 'role', 'authenticated')::text, true);
  select count(*) into n from public.admin_feedback();
  if n <> 5 then raise exception 'FALLO: el admin debía ver 5 (%)', n; end if;
  select f.id into fid from public.admin_feedback() f limit 1;
  perform public.admin_resolve_feedback(fid);
  select count(*) into n from public.admin_feedback();
  if n <> 4 then raise exception 'FALLO: debían quedar 4 (%)', n; end if;

  reset role;
  raise exception 'PRUEBAS OK (todo revertido)';
end $$;
