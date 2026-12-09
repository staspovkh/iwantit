-- Enable row level security with policies that match the current site logic.
--   * Owners: full access to their own lists, items and tags.
--   * Everyone (guests and other users): read public lists, their items and
--     the tags those items use; reserve / unreserve items in public lists.
--   * Non-owners can change only reserve and reserve_message (trigger below).
-- Backward compatible: the site keeps using the anon key with the user's
-- session, so no code changes are needed.

alter table public.wishlist enable row level security;
alter table public.wishlist_item enable row level security;
alter table public.wishlist_tag enable row level security;

-- wishlist ------------------------------------------------------------------
create policy "wishlist: read public or own" on public.wishlist
  for select using (public or "user" = (select auth.uid()));

create policy "wishlist: owner inserts" on public.wishlist
  for insert to authenticated with check ("user" = (select auth.uid()));

create policy "wishlist: owner updates" on public.wishlist
  for update to authenticated
  using ("user" = (select auth.uid()))
  with check ("user" = (select auth.uid()));

create policy "wishlist: owner deletes" on public.wishlist
  for delete to authenticated using ("user" = (select auth.uid()));

-- wishlist_item -------------------------------------------------------------
create policy "item: read in public or own lists" on public.wishlist_item
  for select using (
    "user" = (select auth.uid())
    or exists (
      select 1 from public.wishlist w
      where w.id = wishlist_item.wishlist and w.public
    )
  );

create policy "item: owner inserts into own list" on public.wishlist_item
  for insert to authenticated with check (
    "user" = (select auth.uid())
    and exists (
      select 1 from public.wishlist w
      where w.id = wishlist_item.wishlist and w."user" = (select auth.uid())
    )
  );

create policy "item: owner updates" on public.wishlist_item
  for update to authenticated
  using ("user" = (select auth.uid()))
  with check (
    "user" = (select auth.uid())
    and exists (
      select 1 from public.wishlist w
      where w.id = wishlist_item.wishlist and w."user" = (select auth.uid())
    )
  );

create policy "item: anyone reserves in public lists" on public.wishlist_item
  for update
  using (
    exists (
      select 1 from public.wishlist w
      where w.id = wishlist_item.wishlist and w.public
    )
  )
  with check (
    exists (
      select 1 from public.wishlist w
      where w.id = wishlist_item.wishlist and w.public
    )
  );

create policy "item: owner deletes" on public.wishlist_item
  for delete to authenticated using ("user" = (select auth.uid()));

-- Non-owners may only touch the reservation columns.
create or replace function public.wishlist_item_guard_reservation()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if current_user in ('anon', 'authenticated')
    and old."user" is distinct from (select auth.uid())
    and (to_jsonb(new) - 'reserve' - 'reserve_message')
      is distinct from (to_jsonb(old) - 'reserve' - 'reserve_message')
  then
    raise exception 'Only reserve and reserve_message can be changed'
      using errcode = '42501';
  end if;
  return new;
end;
$$;

create trigger wishlist_item_guard_reservation
  before update on public.wishlist_item
  for each row execute function public.wishlist_item_guard_reservation();

-- wishlist_tag --------------------------------------------------------------
create policy "tag: read own or used in public lists" on public.wishlist_tag
  for select using (
    "user" = (select auth.uid())
    or exists (
      select 1
      from public.wishlist_item i
      join public.wishlist w on w.id = i.wishlist
      where w.public and i.tag @> array[wishlist_tag.id]
    )
  );

create policy "tag: owner inserts" on public.wishlist_tag
  for insert to authenticated with check ("user" = (select auth.uid()));

create policy "tag: owner updates" on public.wishlist_tag
  for update to authenticated
  using ("user" = (select auth.uid()))
  with check ("user" = (select auth.uid()));

create policy "tag: owner deletes" on public.wishlist_tag
  for delete to authenticated using ("user" = (select auth.uid()));
