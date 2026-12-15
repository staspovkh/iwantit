-- Supabase grants execute on new functions to anon and authenticated by
-- default, so «revoke ... from public» left the item_shares helpers callable
-- through the API. They are harmless (a recount, a pure check, a trigger),
-- but only the database itself should call them.
revoke execute on function public.refresh_item_shares(uuid)
  from anon, authenticated;
revoke execute on function public.wishlist_item_shares_changed()
  from anon, authenticated;
revoke execute on function public.item_takes_shares(integer, boolean)
  from anon, authenticated;
