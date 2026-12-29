-- ZONE · 023 · Editar publicaciones: texto, ubicación, comentarios y quién la ve. Se marca como "editada".
alter table public.posts add column if not exists edited_at timestamptz;

grant update (description, visibility, allow_comments, location) on public.posts to authenticated;

create or replace function public.mark_post_edited()
returns trigger language plpgsql set search_path = '' as $$
begin
  if new.description is distinct from old.description then
    new.edited_at := now();
  end if;
  new.updated_at := now();
  return new;
end $$;

drop trigger if exists posts_mark_edited on public.posts;
create trigger posts_mark_edited
  before update of description, location on public.posts
  for each row execute function public.mark_post_edited();
