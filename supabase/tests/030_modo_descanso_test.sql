-- Prueba del modo descanso (después de la migración 030). Éxito = "error": PRUEBAS OK (todo revertido)
do $$
declare a uuid := gen_random_uuid();
begin
  insert into auth.users (id, email, raw_user_meta_data) values (a, 'zone_test_a@example.invalid', '{"username":"zt_desc_a"}');
  insert into public.user_settings (user_id) values (a) on conflict do nothing;

  -- Apagado: nunca es hora de descanso
  if public.in_quiet_hours(a, '2026-01-01 04:00:00+00') then raise exception 'FALLO: descanso apagado'; end if;

  -- 22:00 a 07:00, Colombia (UTC-5)
  update public.user_settings set quiet_hours_enabled = true, quiet_start = 1320, quiet_end = 420, quiet_utc_offset = -300 where user_id = a;
  if not public.in_quiet_hours(a, '2026-01-01 04:00:00+00') then raise exception 'FALLO: 23:00 locales debía ser descanso'; end if;
  if not public.in_quiet_hours(a, '2026-01-01 10:00:00+00') then raise exception 'FALLO: 05:00 locales debía ser descanso'; end if;
  if public.in_quiet_hours(a, '2026-01-01 12:30:00+00') then raise exception 'FALLO: 07:30 locales no es descanso'; end if;
  if public.in_quiet_hours(a, '2026-01-01 18:00:00+00') then raise exception 'FALLO: 13:00 locales no es descanso'; end if;
  if public.in_quiet_hours(a, '2026-01-02 02:59:00+00') then raise exception 'FALLO: 21:59 locales no es descanso'; end if;
  if not public.in_quiet_hours(a, '2026-01-02 03:00:00+00') then raise exception 'FALLO: 22:00 locales ya es descanso'; end if;
  raise exception 'PRUEBAS OK (todo revertido)';
end $$;
