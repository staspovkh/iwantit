-- Storage for item photos that owners upload themselves.
--   * Public bucket: anyone can view a photo by its URL (like parsed pictures).
--   * Files live under "<user id>/...": only that user can upload, replace or
--     delete them.
--   * 5 MB per file, images only (the site compresses to WebP before upload).
-- Additive only: nothing existing changes.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'item-pictures',
  'item-pictures',
  true,
  5242880,
  array['image/webp', 'image/jpeg', 'image/png']
)
on conflict (id) do nothing;

create policy "item-pictures: owner reads own files" on storage.objects
  for select to authenticated using (
    bucket_id = 'item-pictures'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

create policy "item-pictures: owner uploads" on storage.objects
  for insert to authenticated with check (
    bucket_id = 'item-pictures'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

create policy "item-pictures: owner updates" on storage.objects
  for update to authenticated
  using (
    bucket_id = 'item-pictures'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  )
  with check (
    bucket_id = 'item-pictures'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

create policy "item-pictures: owner deletes" on storage.objects
  for delete to authenticated using (
    bucket_id = 'item-pictures'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );
