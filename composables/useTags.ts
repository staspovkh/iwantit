import type { WishlistTag } from '~/types/entities'

type CachedWishlist = { tag?: WishlistTag[] } | null | undefined

// Lists opened earlier keep their tags in cached state: apply a rename or a
// delete there right away (each list also refreshes itself when opened)
const patchCachedWishlists = (
  update: (_tags: WishlistTag[]) => WishlistTag[],
) => {
  const state = useNuxtApp().payload.state as Record<string, CachedWishlist>
  for (const key of Object.keys(state)) {
    const wishlist = state[key]
    if (key.startsWith('$swishlist-') && wishlist?.tag) {
      wishlist.tag = update(wishlist.tag)
    }
  }
}

export function useTags() {
  const {
    loading,
    entities: tags,
    get: getTags,
    add,
    remove,
    sort,
  } = useEntities<WishlistTag>('tag')

  const addTag: typeof add = async (entity, force) => {
    const ok = await add(entity, force)
    if (ok && entity.id) {
      patchCachedWishlists((list) =>
        list.map((tag) => (tag.id === entity.id ? { ...tag, ...entity } : tag)),
      )
    }
    return ok
  }

  const removeTag: typeof remove = async (id, force) => {
    const ok = await remove(id, force)
    if (ok) {
      patchCachedWishlists((list) => list.filter((tag) => tag.id !== id))
    }
    return ok
  }

  return {
    loading,
    tags,
    getTags,
    addTag,
    removeTag,
    sortTags: sort,
  }
}
