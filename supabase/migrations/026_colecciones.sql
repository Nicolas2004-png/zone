-- Colecciones de guardados: carpetas con nombre, privadas, para ordenar lo que guardas.
create table if not exists public.collections (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references public.profiles (id) on delete cascade,
  name       text not null check (char_length(btrim(name)) between 1 and 30),
  created_at timestamptz not null default now()
);
create unique index if not exists collections_user_name_idx on public.collections (user_id, lower(btrim(name)));

alter table public.collections enable row level security;
revoke all on public.collections from anon, authenticated;
grant select on public.collections to authenticated;
grant insert (user_id, name) on public.collections to authenticated;
grant update (name) on public.collections to authenticated;
grant delete on public.collections to authenticated;

drop policy if exists collections_select_own on public.collections;
create policy collections_select_own on public.collections for select to authenticated using (user_id = (select auth.uid()));
drop policy if exists collections_insert_own on public.collections;
create policy collections_insert_own on public.collections for insert to authenticated with check (user_id = (select auth.uid()));
drop policy if exists collections_update_own on public.collections;
create policy collections_update_own on public.collections for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
drop policy if exists collections_delete_own on public.collections;
create policy collections_delete_own on public.collections for delete to authenticated using (user_id = (select auth.uid()));

-- Máximo 20 colecciones por persona.
create or replace function public.limit_collections() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if (select count(*) from public.collections where user_id = new.user_id) >= 20 then
    raise exception 'zone_collections_limit';
  end if;
  new.name := btrim(new.name);
  return new;
end $$;
drop trigger if exists collections_limit on public.collections;
create trigger collections_limit before insert on public.collections for each row execute function public.limit_collections();

-- Cada guardado puede pertenecer a una colección (si se borra la colección, el guardado se queda en "Todos").
alter table public.saved_posts add column if not exists collection_id uuid references public.collections (id) on delete set null;
create index if not exists saved_posts_collection_idx on public.saved_posts (collection_id, created_at desc);

grant update (collection_id) on public.saved_posts to authenticated;
drop policy if exists saved_posts_update_own on public.saved_posts;
create policy saved_posts_update_own on public.saved_posts for update to authenticated
  using (user_id = (select auth.uid()))
  with check (
    user_id = (select auth.uid())
    and (collection_id is null or exists (select 1 from public.collections c where c.id = collection_id and c.user_id = (select auth.uid())))
  );
