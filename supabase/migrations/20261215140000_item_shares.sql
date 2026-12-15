-- Wishes with a quantity, and gifts several people chip in for.
--
-- Additive: the live site keeps working as it is.
--   * wishlist_item.quantity: null or 1 = one gift (as before), N = N pieces,
--     0 = no limit («can be given many times»).
--   * wishlist_item.group_gift: several people chip in for one gift, each
--     optionally says how much.
--   * wishlist_item_share: one share per person per wish (user id, or the
--     hash of a guest's secret, as in wishlist_item_reservation_key). RLS with
--     no policies: only the functions below read or write it.
--   * reserved_quantity / reserved_amount are kept by the functions, so a
--     tile can show «2 of 4» without another query. For a group gift
--     reserved_quantity is the number of people who joined.
--   * A wish with shares gets reserve = 'full' once nothing is left, so the
--     current code and sorting see it as taken. One-gift wishes without shares
--     keep using reserve exactly as before.

alter table public.wishlist_item
  add column quantity integer check (quantity >= 0),
  add column group_gift boolean not null default false,
  add column reserved_quantity integer not null default 0,
  add column reserved_amount numeric;

create table public.wishlist_item_share (
  id uuid primary key default gen_random_uuid(),
  item uuid not null references public.wishlist_item (id) on delete cascade,
  "user" uuid references auth.users (id) on delete cascade,
  token_hash text,
  quantity integer not null default 1 check (quantity > 0),
  amount numeric check (amount >= 0),
  message text,
  created_at timestamptz not null default now(),
  check (("user" is null) <> (token_hash is null)),
  unique (item, "user"),
  unique (item, token_hash)
);

alter table public.wishlist_item_share enable row level security;
revoke all on public.wishlist_item_share from anon, authenticated;

-- Does this wish take shares rather than a single reservation?
create or replace function public.item_takes_shares(
  p_quantity integer,
  p_group_gift boolean
)
returns boolean
language sql immutable set search_path = ''
as $$
  select coalesce(p_quantity, 1) <> 1 or coalesce(p_group_gift, false);
$$;

-- Recount a wish's shares and set reserve to 'full' or null accordingly.
create or replace function public.refresh_item_shares(p_item uuid)
returns void
language plpgsql volatile security definer set search_path = ''
as $$
declare
  v_item public.wishlist_item;
  v_count integer;
  v_quantity integer;
  v_amount numeric;
  v_full boolean;
begin
  select * into v_item from public.wishlist_item where id = p_item;
  if v_item.id is null then
    return;
  end if;

  select count(*), coalesce(sum(s.quantity), 0), sum(s.amount)
  into v_count, v_quantity, v_amount
  from public.wishlist_item_share s
  where s.item = p_item;

  -- A one-gift wish with no shares: its reservation lives in reserve
  if not public.item_takes_shares(v_item.quantity, v_item.group_gift)
    and v_count = 0
  then
    update public.wishlist_item
    set reserved_quantity = 0,
        reserved_amount = null,
        reserve = nullif(reserve, 'full')
    where id = p_item
      and (reserved_quantity <> 0 or reserved_amount is not null
        or reserve = 'full');
    return;
  end if;

  v_full := case
    when v_item.group_gift then
      coalesce(v_item.price, 0) > 0 and coalesce(v_amount, 0) >= v_item.price
    when coalesce(v_item.quantity, 1) = 0 then false
    else v_quantity >= coalesce(v_item.quantity, 1)
  end;

  update public.wishlist_item
  set reserved_quantity = case
        when v_item.group_gift then v_count else v_quantity end,
      reserved_amount = v_amount,
      reserve = case when v_full then 'full' end,
      reserve_message = null
  where id = p_item;
end;
$$;

-- When an editor turns a one-gift wish into one with shares, its existing
-- reservation becomes the first share. Any change to quantity, the group
-- flag or the price recounts.
create or replace function public.wishlist_item_shares_changed()
returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if public.item_takes_shares(new.quantity, new.group_gift)
    and not public.item_takes_shares(old.quantity, old.group_gift)
    and old.reserve is not null
    and old.reserve <> 'full'
    and not exists (
      select 1 from public.wishlist_item_share s where s.item = new.id
    )
  then
    if old.reserve = 'guest' then
      insert into public.wishlist_item_share (item, token_hash, message)
      select new.id, k.token_hash, old.reserve_message
      from public.wishlist_item_reservation_key k
      where k.item = new.id;
      delete from public.wishlist_item_reservation_key where item = new.id;
    elsif exists (select 1 from auth.users u where u.id::text = old.reserve)
    then
      insert into public.wishlist_item_share (item, "user", message)
      values (new.id, old.reserve::uuid, old.reserve_message);
    end if;
  end if;

  perform public.refresh_item_shares(new.id);
  return null;
end;
$$;

create trigger wishlist_item_shares_changed
  after update of quantity, group_gift, price on public.wishlist_item
  for each row
  when (
    old.quantity is distinct from new.quantity
    or old.group_gift is distinct from new.group_gift
    or old.price is distinct from new.price
  )
  execute function public.wishlist_item_shares_changed();

-- Reserve a wish in a public list: the whole gift (one-gift wishes, as
-- before) or a share (p_quantity pieces, or joining a group gift with an
-- optional p_amount). Reserving again adds to the caller's share. Returns the
-- updated row, or nothing when there is not enough left.
drop function public.reserve_wishlist_item(uuid, text, text);
create function public.reserve_wishlist_item(
  p_item uuid,
  p_token text default null,
  p_message text default null,
  p_quantity integer default null,
  p_amount numeric default null
)
returns setof public.wishlist_item
language plpgsql volatile security definer set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_item public.wishlist_item;
  v_row public.wishlist_item;
  v_message text := nullif(left(trim(p_message), 1000), '');
  v_quantity integer;
  v_amount numeric;
  v_taken integer;
begin
  if v_uid is null and (p_token is null or length(p_token) < 32) then
    raise exception 'A guest token is required' using errcode = '22023';
  end if;

  -- Lock the wish so two people can't take the last piece together
  select i.* into v_item
  from public.wishlist_item i
  where i.id = p_item
    and not i.completed
    and exists (
      select 1 from public.wishlist w
      where w.id = i.wishlist and w.public
    )
  for update;

  if v_item.id is null or v_item.reserve is not null then
    return;
  end if;

  -- One-gift wish: as before
  if not public.item_takes_shares(v_item.quantity, v_item.group_gift)
    and not exists (
      select 1 from public.wishlist_item_share s where s.item = p_item
    )
  then
    update public.wishlist_item i
    set reserve = coalesce(v_uid::text, 'guest'),
        reserve_message = v_message
    where i.id = p_item
    returning i.* into v_row;

    delete from public.wishlist_item_reservation_key where item = p_item;
    if v_uid is null then
      insert into public.wishlist_item_reservation_key (item, token_hash)
      values (p_item, public.reservation_token_hash(p_token));
    end if;

    return next v_row;
    return;
  end if;

  -- A share
  if v_item.group_gift then
    v_quantity := 1;
    v_amount := case when p_amount > 0 then round(p_amount, 2) end;
  else
    v_quantity := greatest(coalesce(p_quantity, 1), 1);
    v_amount := null;
    if coalesce(v_item.quantity, 1) > 0 then
      select coalesce(sum(s.quantity), 0) into v_taken
      from public.wishlist_item_share s
      where s.item = p_item;
      if v_quantity > coalesce(v_item.quantity, 1) - v_taken then
        return;
      end if;
    end if;
  end if;

  if v_uid is not null then
    insert into public.wishlist_item_share as s
      (item, "user", quantity, amount, message)
    values (p_item, v_uid, v_quantity, v_amount, v_message)
    on conflict (item, "user") do update
    set quantity = case
          when v_item.group_gift then 1
          else s.quantity + excluded.quantity
        end,
        amount = case
          when excluded.amount is null then s.amount
          else coalesce(s.amount, 0) + excluded.amount
        end,
        message = coalesce(excluded.message, s.message);
  else
    insert into public.wishlist_item_share as s
      (item, token_hash, quantity, amount, message)
    values (p_item, public.reservation_token_hash(p_token), v_quantity,
      v_amount, v_message)
    on conflict (item, token_hash) do update
    set quantity = case
          when v_item.group_gift then 1
          else s.quantity + excluded.quantity
        end,
        amount = case
          when excluded.amount is null then s.amount
          else coalesce(s.amount, 0) + excluded.amount
        end,
        message = coalesce(excluded.message, s.message);
  end if;

  perform public.refresh_item_shares(p_item);
  select * into v_row from public.wishlist_item where id = p_item;
  return next v_row;
end;
$$;

-- Cancel: the caller's own share, or (one-gift wish) the reservation as
-- before. An editor of the list cancelling a wish with shares clears them all.
create or replace function public.unreserve_wishlist_item(
  p_item uuid,
  p_token text default null
)
returns setof public.wishlist_item
language plpgsql volatile security definer set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_hash text := case
    when p_token is not null and length(p_token) >= 32
    then public.reservation_token_hash(p_token)
  end;
  v_row public.wishlist_item;
  v_wishlist uuid;
begin
  select i.wishlist into v_wishlist
  from public.wishlist_item i where i.id = p_item
  for update;
  if v_wishlist is null then
    return;
  end if;

  -- The caller's own share
  delete from public.wishlist_item_share s
  where s.item = p_item
    and (
      (v_uid is not null and s."user" = v_uid)
      or (v_hash is not null and s.token_hash = v_hash)
    );
  if found then
    perform public.refresh_item_shares(p_item);
    select * into v_row from public.wishlist_item where id = p_item;
    return next v_row;
    return;
  end if;

  -- An editor clears every share
  if public.can_edit_wishlist(v_wishlist)
    and exists (
      select 1 from public.wishlist_item_share s where s.item = p_item
    )
  then
    delete from public.wishlist_item_share where item = p_item;
    perform public.refresh_item_shares(p_item);
    select * into v_row from public.wishlist_item where id = p_item;
    return next v_row;
    return;
  end if;

  -- One-gift wish, as before
  update public.wishlist_item i
  set reserve = null,
      reserve_message = null
  where i.id = p_item
    and i.reserve is not null
    and i.reserve <> 'full'
    and (
      (v_uid is not null and i.reserve = v_uid::text)
      or public.can_edit_wishlist(i.wishlist)
      or (
        v_hash is not null
        and (
          i.reserve = p_token
          or exists (
            select 1 from public.wishlist_item_reservation_key k
            where k.item = i.id and k.token_hash = v_hash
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

-- Ids of the wishes the caller reserved or holds a share in.
create or replace function public.my_reserved_items(p_token text default null)
returns setof uuid
language sql stable security definer set search_path = ''
as $$
  select i.id
  from public.wishlist_item i
  where i.reserve is not null
    and i.reserve <> 'full'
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
    )
  union
  select s.item
  from public.wishlist_item_share s
  where s."user" = (select auth.uid())
    or (
      p_token is not null
      and length(p_token) >= 32
      and s.token_hash = public.reservation_token_hash(p_token)
    );
$$;

-- The caller's own shares: how many pieces, how much money.
create or replace function public.my_item_shares(p_token text default null)
returns table (item uuid, quantity integer, amount numeric)
language sql stable security definer set search_path = ''
as $$
  select s.item, s.quantity, s.amount
  from public.wishlist_item_share s
  where s."user" = (select auth.uid())
    or (
      p_token is not null
      and length(p_token) >= 32
      and s.token_hash = public.reservation_token_hash(p_token)
    );
$$;

-- Who took a part of which wish in a list, without user ids, so guests can
-- agree on who buys. Public lists, or lists the caller edits.
create or replace function public.item_shares(
  p_wishlist uuid,
  p_token text default null
)
returns table (
  id uuid,
  item uuid,
  quantity integer,
  amount numeric,
  message text,
  created_at timestamptz,
  mine boolean
)
language sql stable security definer set search_path = ''
as $$
  select s.id, s.item, s.quantity, s.amount, s.message, s.created_at,
    (
      s."user" = (select auth.uid())
      or (
        p_token is not null
        and length(p_token) >= 32
        and s.token_hash = public.reservation_token_hash(p_token)
      )
    ) is true
  from public.wishlist_item_share s
  join public.wishlist_item i on i.id = s.item
  join public.wishlist w on w.id = i.wishlist
  where w.id = p_wishlist
    and (w.public or public.can_edit_wishlist(w.id))
  order by s.created_at;
$$;

-- A guest who signs in keeps their shares too (merged into an existing share
-- of theirs on the same wish).
create or replace function public.claim_guest_reservations(p_token text)
returns setof uuid
language plpgsql volatile security definer set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_hash text;
  v_items uuid[];
  v_item uuid;
begin
  if v_uid is null or p_token is null or length(p_token) < 32 then
    return;
  end if;
  v_hash := public.reservation_token_hash(p_token);

  select coalesce(array_agg(s.item), '{}') into v_items
  from public.wishlist_item_share s
  where s.token_hash = v_hash;

  update public.wishlist_item_share u
  set quantity = case when i.group_gift then 1 else u.quantity + g.quantity end,
      amount = case
        when g.amount is null then u.amount
        else coalesce(u.amount, 0) + g.amount
      end,
      message = coalesce(u.message, g.message)
  from public.wishlist_item_share g
  join public.wishlist_item i on i.id = g.item
  where g.token_hash = v_hash
    and u.item = g.item
    and u."user" = v_uid;

  delete from public.wishlist_item_share g
  where g.token_hash = v_hash
    and exists (
      select 1 from public.wishlist_item_share u
      where u.item = g.item and u."user" = v_uid
    );

  update public.wishlist_item_share
  set "user" = v_uid, token_hash = null
  where token_hash = v_hash;

  foreach v_item in array v_items loop
    perform public.refresh_item_shares(v_item);
  end loop;

  return query
  with claimed as (
    update public.wishlist_item i
    set reserve = v_uid::text
    where i.reserve is not null
      and i.reserve <> 'full'
      and (
        i.reserve = p_token
        or exists (
          select 1 from public.wishlist_item_reservation_key k
          where k.item = i.id and k.token_hash = v_hash
        )
      )
    returning i.id
  ), dropped as (
    delete from public.wishlist_item_reservation_key k
    using claimed c
    where k.item = c.id
  )
  select id from claimed;

  return query select unnest(v_items);
end;
$$;

revoke all on function public.refresh_item_shares(uuid) from public;
revoke all on function public.wishlist_item_shares_changed() from public;
revoke all on function public.reserve_wishlist_item(uuid, text, text, integer, numeric) from public;
revoke all on function public.unreserve_wishlist_item(uuid, text) from public;
revoke all on function public.my_reserved_items(text) from public;
revoke all on function public.my_item_shares(text) from public;
revoke all on function public.item_shares(uuid, text) from public;
revoke all on function public.claim_guest_reservations(text) from public;

grant execute on function public.reserve_wishlist_item(uuid, text, text, integer, numeric)
  to anon, authenticated;
grant execute on function public.unreserve_wishlist_item(uuid, text)
  to anon, authenticated;
grant execute on function public.my_reserved_items(text)
  to anon, authenticated;
grant execute on function public.my_item_shares(text)
  to anon, authenticated;
grant execute on function public.item_shares(uuid, text)
  to anon, authenticated;
grant execute on function public.claim_guest_reservations(text)
  to authenticated;
