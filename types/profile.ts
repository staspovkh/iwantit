import { z } from 'zod'

const text = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .nullish()
    .transform((value) => value || null)

const chips = z.array(z.string().trim().min(1).max(40)).max(20).default([])

export const SIZE_KEYS = [
  'top',
  'bottom',
  'shoes',
  'foot_cm',
  'ring',
  'hat',
  'gloves',
] as const
export type SizeKey = (typeof SIZE_KEYS)[number]

export const LIKE_KEYS = ['colors', 'brands', 'hobbies'] as const
export type LikeKey = (typeof LIKE_KEYS)[number]

export const sizesSchema = z
  .object({
    ...Object.fromEntries(SIZE_KEYS.map((key) => [key, text(20)])),
    custom: z
      .array(
        z.object({
          label: z.string().trim().min(1).max(30),
          value: z.string().trim().min(1).max(30),
        }),
      )
      .max(10)
      .default([]),
  })
  .partial()
export type ProfileSizes = Partial<Record<SizeKey, string | null>> & {
  custom?: { label: string; value: string }[]
}

export const likesSchema = z
  .object(Object.fromEntries(LIKE_KEYS.map((key) => [key, chips])))
  .partial()
export type ProfileLikes = Partial<Record<LikeKey, string[]>>

// What the owner edits; the server fills id, user and is_self
export const profileCardInputSchema = z.object({
  id: z.string().uuid().optional(),
  is_self: z.boolean().optional(),
  name: text(40),
  public: z.boolean().default(false),
  show_sizes: z.boolean().default(true),
  show_likes: z.boolean().default(true),
  show_dislikes: z.boolean().default(true),
  show_birthday: z.boolean().default(false),
  about: text(300),
  birthday_day: z.number().int().min(1).max(31).nullish(),
  birthday_month: z.number().int().min(1).max(12).nullish(),
  sizes: sizesSchema.default({}),
  likes: likesSchema.default({}),
  likes_note: text(500),
  dislikes: chips,
  dislikes_note: text(500),
})
export type ProfileCardInput = z.input<typeof profileCardInputSchema>

export type ProfileCard = {
  id: string
  is_self: boolean
  name: string | null
  order: number
  public: boolean
  show_sizes: boolean
  show_likes: boolean
  show_dislikes: boolean
  show_birthday: boolean
  about: string | null
  birthday_day: number | null
  birthday_month: number | null
  sizes: ProfileSizes
  likes: ProfileLikes
  likes_note: string | null
  dislikes: string[]
  dislikes_note: string | null
}

// What a friend sees: only the sections the owner left on
export type PublicProfileCard = {
  name?: string
  is_self?: boolean
  about?: string
  birthday?: { day: number | null; month: number }
  sizes?: ProfileSizes
  likes?: ProfileLikes
  likes_note?: string
  dislikes?: string[]
  dislikes_note?: string
}

export const PROFILE_CARD_COLUMNS = [
  'id',
  'is_self',
  'name',
  'order',
  'public',
  'show_sizes',
  'show_likes',
  'show_dislikes',
  'show_birthday',
  'about',
  'birthday_day',
  'birthday_month',
  'sizes',
  'likes',
  'likes_note',
  'dislikes',
  'dislikes_note',
].join(', ')
