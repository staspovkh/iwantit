-- Reservation protection, step 2 of 2 (after the new code went live on
-- main, 2026-12-11). Old guest reservations keep the raw guestId in
-- reserve: move it into the hidden key table as a hash, leave the 'guest'
-- marker, and stop direct updates by non-editors.
insert into public.wishlist_item_reservation_key (item, token_hash)
select i.id, public.reservation_token_hash(i.reserve)
from public.wishlist_item i
where i.reserve is not null
  and i.reserve <> 'guest'
  and not exists (select 1 from auth.users u where u.id::text = i.reserve)
on conflict (item) do nothing;

update public.wishlist_item i
set reserve = 'guest'
where i.reserve is not null
  and i.reserve <> 'guest'
  and not exists (select 1 from auth.users u where u.id::text = i.reserve);

-- Reserving and cancelling go only through the functions now.
drop policy "item: anyone reserves in public lists" on public.wishlist_item;
