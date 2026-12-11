-- When a guest signs in, their guest reservations move to their account, so
-- they can cancel them from any device (the «done» screen promises this).
-- Additive: one new function.
create or replace function public.claim_guest_reservations(p_token text)
returns setof uuid
language plpgsql volatile security definer set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
begin
  if v_uid is null or p_token is null or length(p_token) < 32 then
    return;
  end if;

  return query
  with claimed as (
    update public.wishlist_item i
    set reserve = v_uid::text
    where i.reserve is not null
      and (
        i.reserve = p_token
        or exists (
          select 1 from public.wishlist_item_reservation_key k
          where k.item = i.id
            and k.token_hash = public.reservation_token_hash(p_token)
        )
      )
    returning i.id
  ), dropped as (
    delete from public.wishlist_item_reservation_key k
    using claimed c
    where k.item = c.id
  )
  select id from claimed;
end;
$$;

revoke all on function public.claim_guest_reservations(text) from public;
grant execute on function public.claim_guest_reservations(text)
  to authenticated;
