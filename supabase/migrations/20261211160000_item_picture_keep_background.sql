-- Wish pictures are stored as our own square WebP with the background
-- removed (server/utils/itemPicture.ts); the owner can keep the original
-- background instead. Additive, with a default: the current site ignores it.
alter table public.wishlist_item
  add column if not exists picture_keep_background boolean not null default false;

comment on column public.wishlist_item.picture_keep_background is
  'Keep the photo''s own background instead of cutting the product out';
