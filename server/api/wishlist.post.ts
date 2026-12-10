import { getEntity, sharedWishlistIds } from '~/server/utils/entity'

export default defineEventHandler(async (event) => {
  const { id } = await readBody(event)
  const {
    ok,
    payload: wishlist,
    error,
  } = await getEntity(event, 'wishlist', {
    id,
    children: ['item'],
  })
  if (ok && wishlist) {
    const tagIds = Array.from(
      new Set(wishlist?.item?.flatMap((item) => item.tag ?? [])),
    )
    if (tagIds.length) {
      const { payload: tags } = await getEntities(event, 'tag', {
        ids: tagIds,
      })
      wishlist.tag = tags
    }
    // The viewer's role: owner, co-owner («editor») or none
    const userId = event.context.supabase.user?.id
    let role: 'owner' | 'editor' | null = null
    if (userId && 'user' in wishlist && wishlist.user === userId) {
      role = 'owner'
    } else if (
      userId &&
      (await sharedWishlistIds(event)).includes(wishlist.id)
    ) {
      role = 'editor'
    }
    return {
      ok: true,
      payload: { ...wishlist, role },
    }
  }
  return {
    ok: false,
    payload: null,
    error,
  }
})
