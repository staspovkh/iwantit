-- Lists live at the site root (/stas), next to the app's own pages
-- (/my, /p, /join...). Forbid the words those pages use as list addresses.
-- Keep in sync with utils/slug.ts.

do $$
declare
  taken text;
begin
  select string_agg(slug, ', ') into taken
  from public.wishlist
  where lower(slug) in (
    'my', 'p', 'join', 'login', 'api', 'account', 'saved', 'add',
    'invitation', 'nazar-invite', 'admin', 'help', 'about', 'settings',
    'images', 'favicon'
  );
  if taken is not null then
    raise exception 'Lists already use reserved addresses: %', taken;
  end if;
end $$;

alter table public.wishlist
  add constraint wishlist_slug_not_reserved check (
    slug is null or lower(slug) not in (
      'my', 'p', 'join', 'login', 'api', 'account', 'saved', 'add',
      'invitation', 'nazar-invite', 'admin', 'help', 'about', 'settings',
      'images', 'favicon'
    )
  );
