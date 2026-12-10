-- Shared lists: co-owners («співвласники») of a list.
--   * The owner (wishlist.user) invites by a one-time link that lives 7 days;
--     the invited person accepts it after signing in. Up to 5 co-owners.
--   * Co-owners add, edit, sort and delete wishes, like the owner. The
--     list itself (name, public, link, questionnaire, deleting, invites)
--     stays the owner's.
--   * wishlist_item.user becomes «who added the wish»; rights come from the
--     list: «I can edit the list» instead of «I added it».
-- Backward compatible: for the owner can_edit_wishlist() gives what the old
-- checks gave, and nobody is a co-owner until the new screens exist. All in
-- one transaction, so there is no moment without policies.

-- Safety check: every wish must belong to its list's owner, otherwise the
-- new rules would change who can edit it. Aborts the migration if not.
do $$
begin
  if exists (
    select 1 from public.wishlist_item i
    join public.wishlist w on w.id = i.wishlist
    where i."user" is distinct from w."user"
  ) then
    raise exception 'wishlist_item rows whose author is not the list owner';
  end if;
end;
$$;

-- Tables ---------------------------------------------------------------------
create table public.wishlist_member (
  wishlist uuid not null references public.wishlist (id) on delete cascade,
  "user" uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (wishlist, "user")
);
create index wishlist_member_user_idx on public.wishlist_member ("user");

create table public.wishlist_invite (
  token text primary key default encode(extensions.gen_random_bytes(16), 'hex'),
  wishlist uuid not null references public.wishlist (id) on delete cascade,
  created_by uuid not null default auth.uid()
    references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '7 days',
  accepted_by uuid references auth.users (id) on delete set null,
  accepted_at timestamptz
);
create index wishlist_invite_wishlist_idx on public.wishlist_invite (wishlist);

-- «I am the owner or a co-owner». security definer so that the policies of
-- wishlist and wishlist_member do not call each other in a loop.
create or replace function public.can_edit_wishlist(p_wishlist uuid)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
      select 1 from public.wishlist w
      where w.id = p_wishlist and w."user" = (select auth.uid())
    )
    or exists (
      select 1 from public.wishlist_member m
      where m.wishlist = p_wishlist and m."user" = (select auth.uid())
    );
$$;

alter table public.wishlist_member enable row level security;
alter table public.wishlist_invite enable row level security;
revoke all on public.wishlist_member from anon;
revoke all on public.wishlist_invite from anon;

create policy "member: editors read" on public.wishlist_member
  for select to authenticated using (public.can_edit_wishlist(wishlist));

create policy "member: owner removes or self leaves" on public.wishlist_member
  for delete to authenticated using (
    "user" = (select auth.uid())
    or exists (
      select 1 from public.wishlist w
      where w.id = wishlist_member.wishlist and w."user" = (select auth.uid())
    )
  );
-- No insert policy: co-owners are added only by accept_wishlist_invite().

create policy "invite: list owner" on public.wishlist_invite
  for all to authenticated
  using (
    exists (
      select 1 from public.wishlist w
      where w.id = wishlist_invite.wishlist and w."user" = (select auth.uid())
    )
  )
  with check (
    created_by = (select auth.uid())
    and exists (
      select 1 from public.wishlist w
      where w.id = wishlist_invite.wishlist and w."user" = (select auth.uid())
    )
  );

-- What the join page shows: list name, who invites, and whether the link
-- still works. Needs only the token, so it works before signing in.
create or replace function public.get_wishlist_invite(p_token text)
returns jsonb
language sql stable security definer set search_path = ''
as $$
  select jsonb_build_object(
    'wishlist', w.id,
    'slug', w.slug,
    'name', w.name,
    'inviter', p.name,
    'status', case
      when i.accepted_by is not null then 'used'
      when i.expires_at < now() then 'expired'
      when (select count(*) from public.wishlist_member m
            where m.wishlist = w.id) >= 5 then 'full'
      else 'ok'
    end
  )
  from public.wishlist_invite i
  join public.wishlist w on w.id = i.wishlist
  left join public.profile p on p.id = w."user"
  where i.token = p_token;
$$;

-- Accept an invite: signed in, not expired, not used, not the owner, at
-- most 5 co-owners. Returns the list id, or raises.
create or replace function public.accept_wishlist_invite(p_token text)
returns uuid
language plpgsql security definer set search_path = ''
as $$
declare
  v_user uuid := (select auth.uid());
  v_invite public.wishlist_invite;
  v_owner uuid;
begin
  if v_user is null then
    raise exception 'not signed in' using errcode = '42501';
  end if;
  select * into v_invite from public.wishlist_invite
    where token = p_token for update;
  if not found then
    raise exception 'invite not found' using errcode = 'P0002';
  end if;
  select "user" into v_owner from public.wishlist where id = v_invite.wishlist;
  if v_owner = v_user
    or exists (select 1 from public.wishlist_member
               where wishlist = v_invite.wishlist and "user" = v_user) then
    return v_invite.wishlist;
  end if;
  if v_invite.accepted_by is not null then
    raise exception 'invite used' using errcode = '22023';
  end if;
  if v_invite.expires_at < now() then
    raise exception 'invite expired' using errcode = '22023';
  end if;
  if (select count(*) from public.wishlist_member
      where wishlist = v_invite.wishlist) >= 5 then
    raise exception 'too many co-owners' using errcode = '22023';
  end if;
  insert into public.wishlist_member (wishlist, "user")
    values (v_invite.wishlist, v_user);
  update public.wishlist_invite
    set accepted_by = v_user, accepted_at = now()
    where token = p_token;
  return v_invite.wishlist;
end;
$$;

revoke all on function public.can_edit_wishlist(uuid) from public;
grant execute on function public.can_edit_wishlist(uuid) to anon, authenticated;
revoke all on function public.get_wishlist_invite(text) from public;
grant execute on function public.get_wishlist_invite(text) to anon, authenticated;
revoke all on function public.accept_wishlist_invite(text) from public;
grant execute on function public.accept_wishlist_invite(text) to authenticated;

-- wishlist: co-owners also read the list (even a private one) -------------
drop policy "wishlist: read public or own" on public.wishlist;
create policy "wishlist: read public, own or shared" on public.wishlist
  for select using (
    public or "user" = (select auth.uid()) or public.can_edit_wishlist(id)
  );
-- insert, update and delete of the list stay the owner's (unchanged)

-- wishlist_item: rights come from the list ---------------------------------
drop policy "item: read in public or own lists" on public.wishlist_item;
create policy "item: read in public or editable lists" on public.wishlist_item
  for select using (
    "user" = (select auth.uid())
    or public.can_edit_wishlist(wishlist)
    or exists (
      select 1 from public.wishlist w
      where w.id = wishlist_item.wishlist and w.public
    )
  );

drop policy "item: owner inserts into own list" on public.wishlist_item;
create policy "item: editors insert" on public.wishlist_item
  for insert to authenticated with check (
    "user" = (select auth.uid()) and public.can_edit_wishlist(wishlist)
  );

drop policy "item: owner updates" on public.wishlist_item;
create policy "item: editors update" on public.wishlist_item
  for update to authenticated
  using (public.can_edit_wishlist(wishlist))
  with check (public.can_edit_wishlist(wishlist));

drop policy "item: owner deletes" on public.wishlist_item;
create policy "item: editors delete" on public.wishlist_item
  for delete to authenticated using (public.can_edit_wishlist(wishlist));
-- «anyone reserves in public lists» stays as it is

-- Non-editors may only touch the reservation columns.
create or replace function public.wishlist_item_guard_reservation()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if current_user in ('anon', 'authenticated')
    and not public.can_edit_wishlist(old.wishlist)
    and (to_jsonb(new) - 'reserve' - 'reserve_message')
      is distinct from (to_jsonb(old) - 'reserve' - 'reserve_message')
  then
    raise exception 'Only reserve and reserve_message can be changed'
      using errcode = '42501';
  end if;
  return new;
end;
$$;

-- wishlist_tag: also readable when used in a list I can edit --------------
drop policy "tag: read own or used in public lists" on public.wishlist_tag;
create policy "tag: read own or used in public or editable lists"
  on public.wishlist_tag
  for select using (
    "user" = (select auth.uid())
    or exists (
      select 1
      from public.wishlist_item i
      join public.wishlist w on w.id = i.wishlist
      where i.tag @> array[wishlist_tag.id]
        and (w.public or public.can_edit_wishlist(w.id))
    )
  );

-- profile: also readable by people I share a list with --------------------
drop policy "profile: read own or of public list owners" on public.profile;
create policy "profile: read own, public list owners or co-owners"
  on public.profile
  for select using (
    id = (select auth.uid())
    or exists (
      select 1 from public.wishlist w
      where w."user" = profile.id and w.public
    )
    or exists (
      select 1 from public.wishlist w
      where w."user" = profile.id and public.can_edit_wishlist(w.id)
    )
    or exists (
      select 1 from public.wishlist_member m
      where m."user" = profile.id and public.can_edit_wishlist(m.wishlist)
    )
  );

-- wishlist_saved: a list I edit is already in «Мої списки» -----------------
drop policy "saved: save public lists" on public.wishlist_saved;
create policy "saved: save public lists of others" on public.wishlist_saved
  for insert to authenticated with check (
    "user" = (select auth.uid())
    and not public.can_edit_wishlist(wishlist)
    and exists (
      select 1 from public.wishlist w
      where w.id = wishlist_saved.wishlist and w.public
    )
  );

-- Questionnaire: co-owners also see it on a private shared list ------------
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
  where w.id = p_wishlist and w.show_profile and c.public
    and (w.public or public.can_edit_wishlist(w.id));
$$;

-- Whose list it is: the linked «for whom» card's name; for a shared list
-- without one, all names («Стас і Оля»); else the owner's first name.
create or replace function public.wishlist_owner_names(p_wishlists uuid[])
returns table (wishlist uuid, name text)
language sql stable security definer set search_path = ''
as $$
  select w.id,
    coalesce(
      (select c.name from public.profile_card c
        where c.id = w.profile_card and c."user" = w."user"
          and not c.is_self and c.public and w.show_profile),
      (select case when cardinality(x.names) > 1 then
          array_to_string(x.names[1:cardinality(x.names) - 1], ', ')
            || ' і ' || x.names[cardinality(x.names)]
        end
       from (
         select array_agg(n.name order by n.ord, n.at) as names
         from (
           select p.name, 0 as ord, null::timestamptz as at
             from public.profile p
             where p.id = w."user" and p.name is not null
           union all
           select p.name, 1, m.created_at from public.wishlist_member m
             join public.profile p on p.id = m."user"
             where m.wishlist = w.id and p.name is not null
         ) n
       ) x),
      p.name
    )
  from public.wishlist w
  left join public.profile p on p.id = w."user"
  where w.id = any (p_wishlists)
    and (w.public or public.can_edit_wishlist(w.id));
$$;
