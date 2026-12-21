-- =====================================================================
-- ZONE · Migración 018 · Cuentas oficiales verificadas automáticamente
-- Pégala en Supabase → SQL Editor → Run (después de la 017). Se puede ejecutar varias veces.
--
-- Las cuentas cuyo correo esté en la lista official_emails reciben la Z azul solas
-- apenas CONFIRMAN su correo (con el código). Así nadie puede quedarse con la Z azul
-- registrando ese correo sin ser su dueño: sin acceso a la bandeja no hay confirmación.
-- Para agregar otra cuenta oficial más adelante:
--   insert into public.official_emails (email) values ('otra@correo.com');
-- =====================================================================

create table if not exists public.official_emails (
  email text primary key check (email = lower(email))
);
alter table public.official_emails enable row level security;
revoke all on public.official_emails from anon, authenticated;

insert into public.official_emails (email) values ('zonesocialapp2026@gmail.com') on conflict do nothing;

create or replace function public.verify_official_account() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.email_confirmed_at is not null
     and exists (select 1 from public.official_emails where email = lower(new.email)) then
    update public.profiles set is_verified = true where id = new.id;
  end if;
  return new;
end $$;
revoke all on function public.verify_official_account() from public, anon, authenticated;

-- El nombre empieza por "zz" para que corra después de la creación del perfil.
drop trigger if exists zz_official_verify_ins on auth.users;
create trigger zz_official_verify_ins after insert on auth.users
  for each row execute function public.verify_official_account();
drop trigger if exists zz_official_verify_upd on auth.users;
create trigger zz_official_verify_upd after update of email_confirmed_at on auth.users
  for each row execute function public.verify_official_account();

-- Si la cuenta oficial ya existe y está confirmada, se verifica ahora mismo.
update public.profiles set is_verified = true
 where id in (select u.id from auth.users u
               where u.email_confirmed_at is not null
                 and lower(u.email) in (select email from public.official_emails));
