-- Menciones con @usuario en publicaciones y comentarios: avisan a la persona mencionada.
-- Respeta "Quién puede mencionarte" (todos / seguidores / nadie), bloqueos y quién puede ver la publicación.
create or replace function public.notify_mentions(p_text text, p_sender uuid, p_post uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare
  p public.posts%rowtype;
  u text;
  r record;
begin
  if p_text is null or p_text !~ '@' then return; end if;
  select * into p from public.posts where id = p_post;
  if not found then return; end if;
  for u in
    select distinct lower(regexp_replace(m[2], '\.+$', ''))
    from regexp_matches(p_text, '(^|[^a-zA-Z0-9._@])@([a-zA-Z0-9._]{3,30})', 'g') as m
    limit 10
  loop
    select pr.id, coalesce(s.allow_mentions_from, 'everyone') as allow into r
      from public.profiles pr
      left join public.user_settings s on s.user_id = pr.id
     where pr.username = u;
    if not found or r.id = p_sender or r.allow = 'none' then continue; end if;
    if r.allow = 'followers'
       and not exists (select 1 from public.follows f where f.follower_id = p_sender and f.following_id = r.id) then
      continue;
    end if;
    if not public.can_view_post(r.id, p.user_id, p.visibility) then continue; end if;
    if exists (select 1 from public.notifications n
                where n.recipient_id = r.id and n.sender_id = p_sender and n.type = 'mention' and n.reference_id = p_post) then
      continue;
    end if;
    perform public.create_notification(r.id, p_sender, 'mention', p_post);
  end loop;
end $$;
revoke all on function public.notify_mentions(text, uuid, uuid) from public, anon, authenticated;

create or replace function public.mentions_in_post() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  perform public.notify_mentions(new.description, new.user_id, new.id);
  return new;
end $$;
revoke all on function public.mentions_in_post() from public, anon, authenticated;
drop trigger if exists post_mentions_ins on public.posts;
create trigger post_mentions_ins after insert on public.posts for each row execute function public.mentions_in_post();
drop trigger if exists post_mentions_upd on public.posts;
create trigger post_mentions_upd after update of description on public.posts
  for each row when (new.description is distinct from old.description) execute function public.mentions_in_post();

create or replace function public.mentions_in_comment() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  perform public.notify_mentions(new.content, new.user_id, new.post_id);
  return new;
end $$;
revoke all on function public.mentions_in_comment() from public, anon, authenticated;
drop trigger if exists comment_mentions on public.comments;
create trigger comment_mentions after insert on public.comments for each row execute function public.mentions_in_comment();
