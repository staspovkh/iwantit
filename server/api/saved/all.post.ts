import type { SupabaseClient } from '@supabase/supabase-js'

type SavedRow = {
  created_at: string
  wishlist: {
    id: string
    name: string | null
    slug: string | null
    wishlist_item: { count: number }[]
  } | null
}

// Friends' lists the signed-in user saved, newest first, with the owner's
// first name. Lists that were deleted or made private drop out (RLS).
export default defineEventHandler(async (event) => {
  const { user } = event.context.supabase
  // Until the generated types know the new tables
  const client = event.context.supabase.client as SupabaseClient
  const { data, error } = await client
    .from('wishlist_saved')
    .select('created_at, wishlist (id, name, slug, wishlist_item (count))')
    .eq('user', user.id)
    .order('created_at', { ascending: false })
  if (error) {
    return { ok: false, payload: [] }
  }
  const rows = ((data ?? []) as unknown as SavedRow[]).filter(
    (row) => row.wishlist,
  )
  // The linked «for whom» card's name, otherwise the owner's first name
  const listIds = rows.map((row) => row.wishlist!.id)
  const { data: names } = await client.rpc('wishlist_owner_names', {
    p_wishlists: listIds,
  })
  const ownerName = (id: string) =>
    (names as { wishlist: string; name: string | null }[] | null)?.find(
      (row) => row.wishlist === id,
    )?.name ?? null
  return {
    ok: true,
    payload: rows.map(({ wishlist, created_at }) => ({
      id: wishlist!.id,
      name: wishlist!.name,
      slug: wishlist!.slug,
      count: wishlist!.wishlist_item?.[0]?.count ?? 0,
      ownerName: ownerName(wishlist!.id),
      savedAt: created_at,
    })),
  }
})
