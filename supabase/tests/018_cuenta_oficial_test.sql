-- =====================================================================
-- ZONE · Prueba de cuenta oficial (después de la migración 018).
-- Éxito = un "error" que dice:  PRUEBAS OK (todo revertido)
-- =====================================================================
do $$
declare
  a uuid := gen_random_uuid();   -- oficial, sin confirmar
  b uuid := gen_random_uuid();   -- persona común, confirmada
  c uuid := gen_random_uuid();   -- oficial, confirmada desde el inicio
begin
  insert into public.official_emails (email) values ('zone_test_oficial@example.invalid') on conflict do nothing;

  insert into auth.users (id, email, raw_user_meta_data) values
    (a, 'ZONE_test_oficial@example.invalid', '{"username":"zt_a"}'),
    (b, 'zone_test_b@example.invalid', '{"username":"zt_b"}');
  insert into auth.users (id, email, email_confirmed_at, raw_user_meta_data) values
    (c, 'zone_test_oficial@example.invalid', now(), '{"username":"zt_c"}');

  if (select is_verified from public.profiles where id = a) then raise exception 'FALLO: se verificó sin confirmar el correo'; end if;
  if (select is_verified from public.profiles where id = b) then raise exception 'FALLO: se verificó una cuenta común'; end if;
  if not (select is_verified from public.profiles where id = c) then raise exception 'FALLO: la oficial confirmada no se verificó'; end if;

  update auth.users set email_confirmed_at = now() where id = a;
  if not (select is_verified from public.profiles where id = a) then raise exception 'FALLO: no se verificó al confirmar el correo'; end if;

  update auth.users set email_confirmed_at = now() where id = b;
  if (select is_verified from public.profiles where id = b) then raise exception 'FALLO: se verificó una cuenta común al confirmar'; end if;

  raise exception 'PRUEBAS OK (todo revertido)';
end $$;
