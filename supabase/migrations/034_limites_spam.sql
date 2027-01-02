-- Límites contra spam: si alguien publica, comenta, escribe o sigue demasiado rápido, se frena un momento.
-- Son generosos: una persona normal nunca los nota.
create index if not exists posts_user_created_idx on public.posts (user_id, created_at desc);
create index if not exists comments_user_created_idx on public.comments (user_id, created_at desc);
create index if not exists messages_sender_created_idx on public.messages (sender_id, created_at desc);
create index if not exists follows_follower_created_idx on public.follows (follower_id, created_at desc);

create or replace function public.rate_limit_posts() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if (select count(*) from public.posts where user_id = new.user_id and created_at > now() - interval '1 hour') >= 20 then
    raise exception 'zone_rate_limit';
  end if;
  return new;
end $$;

create or replace function public.rate_limit_comments() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if (select count(*) from public.comments where user_id = new.user_id and created_at > now() - interval '10 minutes') >= 30 then
    raise exception 'zone_rate_limit';
  end if;
  return new;
end $$;

create or replace function public.rate_limit_messages() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if (select count(*) from public.messages where sender_id = new.sender_id and created_at > now() - interval '1 minute') >= 40 then
    raise exception 'zone_rate_limit';
  end if;
  return new;
end $$;

create or replace function public.rate_limit_follows() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if (select count(*) from public.follows where follower_id = new.follower_id and created_at > now() - interval '1 hour') >= 60 then
    raise exception 'zone_rate_limit';
  end if;
  return new;
end $$;

revoke all on function public.rate_limit_posts(), public.rate_limit_comments(), public.rate_limit_messages(), public.rate_limit_follows() from public, anon, authenticated;

drop trigger if exists rate_limit_posts on public.posts;
create trigger rate_limit_posts before insert on public.posts for each row execute function public.rate_limit_posts();
drop trigger if exists rate_limit_comments on public.comments;
create trigger rate_limit_comments before insert on public.comments for each row execute function public.rate_limit_comments();
drop trigger if exists rate_limit_messages on public.messages;
create trigger rate_limit_messages before insert on public.messages for each row execute function public.rate_limit_messages();
drop trigger if exists rate_limit_follows on public.follows;
create trigger rate_limit_follows before insert on public.follows for each row execute function public.rate_limit_follows();
