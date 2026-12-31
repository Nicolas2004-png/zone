-- Prueba del límite del asistente (después de la migración 032). Éxito = "error": PRUEBAS OK (todo revertido)
do $$
declare a uuid := gen_random_uuid(); r int; e text;
begin
  insert into auth.users (id, email, raw_user_meta_data) values (a, 'zone_test_a@example.invalid', '{"username":"zt_ia_a"}');
  perform set_config('request.jwt.claims', json_build_object('sub', a::text, 'role', 'authenticated')::text, true);
  set local role authenticated;

  if public.ai_remaining(3) <> 3 then raise exception 'FALLO: debían quedar 3'; end if;
  r := public.ai_take_quota(3);
  if r <> 2 then raise exception 'FALLO: tras la 1.ª debían quedar 2 (%)', r; end if;
  perform public.ai_take_quota(3);
  r := public.ai_take_quota(3);
  if r <> 0 then raise exception 'FALLO: tras la 3.ª debían quedar 0 (%)', r; end if;
  begin perform public.ai_take_quota(3); e := null; exception when others then e := sqlerrm; end;
  if e is distinct from 'zone_ai_limit' then raise exception 'FALLO: no frenó la 4.ª (%)', e; end if;

  perform public.ai_refund_quota();
  if public.ai_remaining(3) <> 1 then raise exception 'FALLO: la devolución no funcionó'; end if;

  begin perform 1 from public.ai_usage limit 1; e := 'leyó'; exception when insufficient_privilege then e := null; end;
  if e is not null then raise exception 'FALLO: leyó ai_usage directamente'; end if;

  reset role;
  raise exception 'PRUEBAS OK (todo revertido)';
end $$;
