-- Questionnaires («Анкети»): sizes, likes and «don't gift me», the owner's
-- own one plus cards «for whom» (a child, a partner). A list shows one card.
-- Additive only: a new table, two functions and two new columns in
-- wishlist (nullable / with a default). The current site reads wishlist
-- with an explicit column list, so it never notices them.
--   * Only the owner reads and writes the table directly; anon gets nothing.
--   * Others read a card only through list_profile_card(), which checks the
--     list and the switches and drops hidden sections.
--   * A card is hidden until its owner turns it on; birthday is off too.
--   * No home address, no surname or photo for children's cards.

create table public.profile_card (
  id uuid primary key default gen_random_uuid(),
  "user" uuid not null default auth.uid()
    references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  "order" numeric not null default 0,
  is_self boolean not null default false,             -- the owner's own card
  name text check (char_length(name) <= 40),          -- «for whom»; own card uses profile.name
  public boolean not null default false,              -- master switch
  show_sizes boolean not null default true,
  show_likes boolean not null default true,
  show_dislikes boolean not null default true,
  show_birthday boolean not null default false,
  about text check (char_length(about) <= 300),
  birthday_day smallint check (birthday_day between 1 and 31),
  birthday_month smallint check (birthday_month between 1 and 12),
  sizes jsonb not null default '{}' check (pg_column_size(sizes) <= 4096),
  likes jsonb not null default '{}' check (pg_column_size(likes) <= 4096),
  likes_note text check (char_length(likes_note) <= 500),
  dislikes text[] not null default '{}' check (cardinality(dislikes) <= 20),
  dislikes_note text check (char_length(dislikes_note) <= 500)
);

create unique index profile_card_one_self
  on public.profile_card ("user") where is_self;

alter table public.profile_card enable row level security;
revoke all on public.profile_card from anon;

create policy "profile_card: owner only" on public.profile_card
  for all to authenticated
  using ("user" = (select auth.uid()))
  with check ("user" = (select auth.uid()));

create or replace function public.profile_card_touch()
returns trigger language plpgsql set search_path = ''
as $$ begin new.updated_at = now(); return new; end; $$;

create trigger profile_card_touch before update on public.profile_card
  for each row execute function public.profile_card_touch();

-- Which card a list shows; null = the owner's own card.
-- show_profile = false is «Не показувати».
alter table public.wishlist
  add column if not exists profile_card uuid
    references public.profile_card (id) on delete set null,
  add column if not exists show_profile boolean not null default true;

-- The card a public list shows, with hidden sections left out; null when
-- the list is private, the card is off or the list hides it. A card of
-- another user linked to the list never matches (c.user = w.user).
create or replace function public.list_profile_card(p_wishlist uuid)
returns jsonb
language sql stable security definer set search_path = ''
as $$
  select jsonb_strip_nulls(jsonb_build_object(
    'name', case when c.is_self then p.name else c.name end,
    'is_self', c.is_self,
    'about', c.about,
    'birthday', case when c.show_birthday and c.birthday_month is not null
      then jsonb_build_object('day', c.birthday_day, 'month', c.birthday_month) end,
    'sizes', case when c.show_sizes then c.sizes end,
    'likes', case when c.show_likes then c.likes end,
    'likes_note', case when c.show_likes then c.likes_note end,
    'dislikes', case when c.show_dislikes then to_jsonb(c.dislikes) end,
    'dislikes_note', case when c.show_dislikes then c.dislikes_note end
  ))
  from public.wishlist w
  join public.profile_card c
    on c."user" = w."user"
   and (c.id = w.profile_card or (w.profile_card is null and c.is_self))
  left join public.profile p on p.id = w."user"
  where w.id = p_wishlist and w.public and w.show_profile and c.public;
$$;

-- Whose list it is, for headers and «Збережені»: the name of the linked
-- «for whom» card when that card is on, otherwise the owner's first name.
-- Public lists only.
create or replace function public.wishlist_owner_names(p_wishlists uuid[])
returns table (wishlist uuid, name text)
language sql stable security definer set search_path = ''
as $$
  select w.id,
    coalesce(
      (select c.name from public.profile_card c
        where c.id = w.profile_card and c."user" = w."user"
          and not c.is_self and c.public and w.show_profile),
      p.name
    )
  from public.wishlist w
  left join public.profile p on p.id = w."user"
  where w.id = any (p_wishlists) and w.public;
$$;

revoke all on function public.list_profile_card(uuid) from public;
grant execute on function public.list_profile_card(uuid) to anon, authenticated;
revoke all on function public.wishlist_owner_names(uuid[]) from public;
grant execute on function public.wishlist_owner_names(uuid[]) to anon, authenticated;
