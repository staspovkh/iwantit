-- Public first names of users, shown on friends' saved lists.
-- Additive only: a new table, a trigger on new sign-ups and a one-time fill.
--   * Only the first name is kept (first word of the Google name).
--   * Everyone can read the profile of a person who has a public list;
--     otherwise only the person themselves.
--   * A person can change only their own name; rows are created by the
--     trigger, nobody inserts or deletes them by hand.

create table public.profile (
  id uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  name text
);

alter table public.profile enable row level security;

create policy "profile: read own or of public list owners" on public.profile
  for select using (
    id = (select auth.uid())
    or exists (
      select 1 from public.wishlist w
      where w."user" = profile.id and w.public
    )
  );

create policy "profile: owner updates" on public.profile
  for update to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

-- First word of the name Google gave us
create or replace function public.first_name(meta jsonb)
returns text
language sql
immutable
set search_path = ''
as $$
  select nullif(
    split_part(
      trim(coalesce(meta ->> 'given_name', meta ->> 'full_name', meta ->> 'name', '')),
      ' ',
      1
    ),
    ''
  )
$$;

create or replace function public.handle_new_user_profile()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profile (id, name)
  values (new.id, public.first_name(new.raw_user_meta_data))
  on conflict (id) do nothing;
  return new;
end;
$$;

create trigger on_auth_user_created_profile
  after insert on auth.users
  for each row execute function public.handle_new_user_profile();

-- Existing users, once
insert into public.profile (id, name)
select id, public.first_name(raw_user_meta_data) from auth.users
on conflict (id) do nothing;
