import type { WishlistItem } from '~/types/entities'

// Three kinds of wish (see supabase/migrations/*_item_shares.sql):
//   one   — one gift, one reservation (item.reserve), as always
//   many  — N pieces (quantity N) or no limit (quantity 0), each guest takes
//           some of them
//   group — several people chip in for one gift
export type GiftKind = 'one' | 'many' | 'group'

type ShareFields = Pick<
  WishlistItem,
  'quantity' | 'group_gift' | 'reserved_quantity' | 'reserved_amount'
>

export const giftKind = (item?: ShareFields | null): GiftKind => {
  if (item?.group_gift) return 'group'
  if ((item?.quantity ?? 1) !== 1) return 'many'
  return 'one'
}

// The wish takes shares rather than a single reservation
export const takesShares = (item?: ShareFields | null) =>
  giftKind(item) !== 'one'

export const unlimited = (item?: ShareFields | null) =>
  giftKind(item) === 'many' && item?.quantity === 0

// Pieces still free; Infinity when there's no limit (a group gift is
// counted in money, not pieces)
export const piecesLeft = (item?: ShareFields | null) => {
  if (unlimited(item) || giftKind(item) === 'group') return Infinity
  return Math.max((item?.quantity ?? 1) - (item?.reserved_quantity ?? 0), 0)
}

// Can this guest still reserve it? `mine`: they already hold a part (one
// part per guest)
export const canStillReserve = (
  item: ShareFields & Pick<WishlistItem, 'reserve' | 'completed'>,
  mine: boolean,
) => !item.completed && !item.reserve && !mine && piecesLeft(item) > 0

// One share of the caller's
export type MyShare = { item: string; quantity: number; amount?: number | null }

// Someone's share as other guests see it (no user ids)
export type ItemShare = {
  id: string
  item: string
  quantity: number
  amount?: number | null
  message?: string | null
  created_at?: string
  mine?: boolean
}
