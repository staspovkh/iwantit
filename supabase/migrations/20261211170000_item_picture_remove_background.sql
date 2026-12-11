-- The background is now kept by default and cut away only when the owner
-- asks for it: replace picture_keep_background (added an hour earlier, not
-- used by the live site) with picture_remove_background, off by default.
alter table public.wishlist_item
  add column if not exists picture_remove_background boolean not null default false;

comment on column public.wishlist_item.picture_remove_background is
  'Cut the product out of its photo (Cloudflare segment=foreground)';

alter table public.wishlist_item
  drop column if exists picture_keep_background;
