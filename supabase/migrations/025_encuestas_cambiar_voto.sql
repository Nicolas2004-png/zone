-- Encuestas: se puede cambiar el voto o quitarlo mientras la encuesta siga abierta.
-- Tocar otra opción cambia el voto; tocar la misma opción lo quita.
create or replace function public.vote_poll(p_post uuid, p_option uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := auth.uid();
  p public.posts%rowtype;
  current_option uuid;
begin
  if uid is null then raise exception 'zone_not_authenticated'; end if;
  select * into p from public.posts where id = p_post;
  if not found or not p.is_poll then raise exception 'zone_not_poll'; end if;
  if not public.can_view_post(uid, p.user_id, p.visibility) then raise exception 'zone_forbidden'; end if;
  if p.poll_ends_at <= now() then raise exception 'zone_poll_closed'; end if;
  if not exists (select 1 from public.poll_options where id = p_option and post_id = p_post) then raise exception 'zone_bad_option'; end if;

  select option_id into current_option from public.poll_votes where post_id = p_post and user_id = uid;
  if current_option is null then
    insert into public.poll_votes (post_id, user_id, option_id) values (p_post, uid, p_option);
  elsif current_option = p_option then
    delete from public.poll_votes where post_id = p_post and user_id = uid;
  else
    update public.poll_votes set option_id = p_option where post_id = p_post and user_id = uid;
  end if;
end $$;

revoke all on function public.vote_poll(uuid, uuid) from public, anon;
grant execute on function public.vote_poll(uuid, uuid) to authenticated;
