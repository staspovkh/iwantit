-- Reservations that only the person who made them can cancel.
--
-- Step 1 of 2, additive: the live site keeps working as it is.
--   * wishlist_item_reservation_key holds a SHA-256 hash of a guest's secret
--     (the guestId cookie). The table has RLS and no policies, so nobody can
--     read it through the API; only the functions below touch it.
--   * reserve_wishlist_item / unreserve_wishlist_item / my_reserved_items do
--     all the checks inside the database.
--       signed-in user: reserve = their user id (as before)
--       guest:          reserve = 'guest', the hash goes to the key table
--     Cancelling is allowed to the person who reserved (user id or guest
--     secret) and to the list's editors (owner and co-owners).
--     Guest reservations made before this change store the guestId itself in
--     reserve; those are matched directly until step 2 converts them.
-- Step 2 (a later migration, after the new code is live) drops the
-- «anyone reserves in public lists» policy and converts old guest rows.

create table public.wishlist_item_reservation_key (
  item uuid primary key
    references public.wishlist_item (id) on delete cascade,
  token_hash text not null,
  created_at timestamptz not null default now()
);

alter table public.wishlist_item_reservation_key enable row level security;
revoke all on public.wishlist_item_reservation_key from anon, authenticated;

create or replace function public.reservation_token_hash(p_token text)
returns text
language sql immutable set search_path = ''
as $$
  select encode(sha256(convert_to(p_token, 'UTF8')), 'hex');
$$;

-- Reserve a wish in a public list. Returns the updated row, or nothing when
-- the wish is already reserved, done, or not in a public list.
create or replace function public.reserve_wishlist_item(
  p_item uuid,
  p_token text default null,
  p_message text default null
)
returns setof public.wishlist_item
language plpgsql volatile security definer set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_row public.wishlist_item;
begin
  if v_uid is null and (p_token is null or length(p_token) < 32) then
    raise exception 'A guest token is required' using errcode = '22023';
  end if;

  update public.wishlist_item i
  set reserve = coalesce(v_uid::text, 'guest'),
      reserve_message = nullif(left(trim(p_message), 1000), '')
  where i.id = p_item
    and i.reserve is null
    and not i.completed
    and exists (
      select 1 from public.wishlist w
      where w.id = i.wishlist and w.public
    )
  returning i.* into v_row;

  if v_row.id is null then
    return;
  end if;

  delete from public.wishlist_item_reservation_key where item = p_item;
  if v_uid is null then
    insert into public.wishlist_item_reservation_key (item, token_hash)
    values (p_item, public.reservation_token_hash(p_token));
  end if;

  return next v_row;
end;
$$;

-- Cancel a reservation: the person who made it, or an editor of the list.
create or replace function public.unreserve_wishlist_item(
  p_item uuid,
  p_token text default null
)
returns setof public.wishlist_item
language plpgsql volatile security definer set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_row public.wishlist_item;
begin
  update public.wishlist_item i
  set reserve = null,
      reserve_message = null
  where i.id = p_item
    and i.reserve is not null
    and (
      (v_uid is not null and i.reserve = v_uid::text)
      or public.can_edit_wishlist(i.wishlist)
      or (
        p_token is not null
        and length(p_token) >= 32
        and (
          i.reserve = p_token
          or exists (
            select 1 from public.wishlist_item_reservation_key k
            where k.item = i.id
              and k.token_hash = public.reservation_token_hash(p_token)
          )
        )
      )
    )
  returning i.* into v_row;

  if v_row.id is null then
    return;
  end if;

  delete from public.wishlist_item_reservation_key where item = p_item;
  return next v_row;
end;
$$;

-- Ids of the wishes the caller reserved (by user id and/or guest token).
create or replace function public.my_reserved_items(p_token text default null)
returns setof uuid
language sql stable security definer set search_path = ''
as $$
  select i.id
  from public.wishlist_item i
  where i.reserve is not null
    and (
      i.reserve = (select auth.uid())::text
      or (
        p_token is not null
        and length(p_token) >= 32
        and (
          i.reserve = p_token
          or exists (
            select 1 from public.wishlist_item_reservation_key k
            where k.item = i.id
              and k.token_hash = public.reservation_token_hash(p_token)
          )
        )
      )
    );
$$;

revoke all on function public.reserve_wishlist_item(uuid, text, text) from public;
revoke all on function public.unreserve_wishlist_item(uuid, text) from public;
revoke all on function public.my_reserved_items(text) from public;
grant execute on function public.reserve_wishlist_item(uuid, text, text)
  to anon, authenticated;
grant execute on function public.unreserve_wishlist_item(uuid, text)
  to anon, authenticated;
grant execute on function public.my_reserved_items(text)
  to anon, authenticated;
