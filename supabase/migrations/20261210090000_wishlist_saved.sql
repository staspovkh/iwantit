-- Friends' lists a signed-in user saved, for the "Saved lists" menu.
-- Additive only: a new table, nothing existing changes.
--   * Each user sees and manages only their own saved rows.
--   * Only public lists can be saved; a list that becomes private or is
--     deleted drops out (the join is filtered by the wishlist policies, and
--     deleting the list deletes its saved rows).
-- Guests keep saved lists in their browser; the site moves them here when
-- they sign in.

create table public.wishlist_saved (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  "user" uuid not null default auth.uid()
    references auth.users (id) on delete cascade,
  wishlist uuid not null
    references public.wishlist (id) on delete cascade,
  unique ("user", wishlist)
);

create index wishlist_saved_wishlist_idx on public.wishlist_saved (wishlist);

alter table public.wishlist_saved enable row level security;

grant select, insert, delete on public.wishlist_saved to authenticated;

create policy "saved: read own" on public.wishlist_saved
  for select to authenticated using ("user" = (select auth.uid()));

create policy "saved: save public lists" on public.wishlist_saved
  for insert to authenticated with check (
    "user" = (select auth.uid())
    and exists (
      select 1 from public.wishlist w
      where w.id = wishlist_saved.wishlist and w.public
    )
  );

create policy "saved: remove own" on public.wishlist_saved
  for delete to authenticated using ("user" = (select auth.uid()));
