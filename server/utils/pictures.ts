import type { H3Event } from 'h3'
import { PICTURE_BUCKET, storedPicturePath } from '~/utils/pictures'

// Pictures of the current user's item (or of every item in their list),
// read before a change
export const getItemPictures = async (
  event: H3Event,
  id?: string,
  by: 'id' | 'wishlist' = 'id',
) => {
  const { client, user } = event.context.supabase
  if (!id || !user) {
    return []
  }
  const { data } = await client
    .from('wishlist_item')
    .select('picture')
    .eq(by, id)
    .eq('user', user.id)
  return ((data ?? []) as { picture: unknown[] | null }[])
    .flatMap((row) => row.picture ?? [])
    .filter((url): url is string => typeof url === 'string')
}

// Delete uploaded photos that are no longer used; best effort, never throws
export const removeStoredPictures = async (
  event: H3Event,
  urls: string[],
  keep: string[] = [],
) => {
  const supabaseUrl = useRuntimeConfig(event).public.supabase.url as string
  const paths = urls
    .filter((url) => !keep.includes(url))
    .map((url) => storedPicturePath(supabaseUrl, url))
    .filter((path): path is string => Boolean(path))
  if (paths.length) {
    try {
      await event.context.supabase.client.storage
        .from(PICTURE_BUCKET)
        .remove(paths)
    } catch {
      /* an orphaned file is harmless */
    }
  }
}
