import type { LocationQueryValue } from 'vue-router'
import type { WishlistItem, WishlistTag } from '~/types/entities'

export type WishlistSort = 'own' | 'level' | 'cheap' | 'expensive'
export const WISHLIST_SORTS: WishlistSort[] = [
  'own',
  'level',
  'cheap',
  'expensive',
]

// Highest first, like the hearts read
export const WISHLIST_LEVELS = [2, 1, 0] as const

const levelOf = (item: WishlistItem) =>
  Math.min(Math.max(item.level ?? 0, 0), 2)

// Nobody holds it and there's something left to give
export const isFree = (item: WishlistItem) =>
  !item.completed && !item.reserve && piecesLeft(item) > 0

const asList = (value: LocationQueryValue | LocationQueryValue[] | undefined) =>
  (Array.isArray(value) ? value : [value]).filter(
    (entry): entry is string => typeof entry === 'string' && entry !== '',
  )

// Filters and order of the wishes on a list page. They live in the address
// (?tag=…&tag=…&level=2&free=1&sort=cheap), so a filtered list can be
// shared and «Назад» steps through them.
// Within a group the choices add up (any of the picked tags / levels),
// between groups they narrow down (tag AND level AND free)
export function useWishlistFilters(options: {
  items: Ref<WishlistItem[]>
  tags: Ref<WishlistTag[] | undefined>
  // Guests can keep only the wishes nobody has taken yet
  guest: Ref<boolean>
}) {
  const route = useRoute()
  const router = useRouter()

  const tags = ref<string[]>([])
  const levels = ref<number[]>([])
  const free = ref(false)
  const sort = ref<WishlistSort>('own')

  // Only tags some wish has, in the owner's order
  const tagOptions = computed(() =>
    (options.tags.value ?? [])
      .map((tag) => tag.name ?? '')
      .filter(
        (name) =>
          name && options.items.value.some((item) => item.tag?.includes(name)),
      ),
  )
  const levelOptions = computed(() =>
    WISHLIST_LEVELS.filter((level) =>
      options.items.value.some((item) => levelOf(item) === level),
    ),
  )
  // A filter shows only when it can split the list
  const showLevels = computed(() => levelOptions.value.length > 1)
  const showFree = computed(
    () =>
      options.guest.value &&
      options.items.value.some(isFree) &&
      options.items.value.some((item) => !isFree(item)),
  )
  const showSort = computed(() => options.items.value.length > 1)
  const showFilters = computed(
    () => showFree.value || showLevels.value || tagOptions.value.length > 0,
  )

  // Picks that no longer exist (a tag renamed, the last ♥♥♥ wish removed)
  // don't count, so the list never stays empty for an invisible reason
  const activeTags = computed(() =>
    tags.value.filter((name) => tagOptions.value.includes(name)),
  )
  const activeLevels = computed(() => {
    const available: number[] = showLevels.value ? [...levelOptions.value] : []
    return levels.value.filter((level) => available.includes(level))
  })
  const activeFree = computed(() => free.value && options.guest.value)
  const filtered = computed(
    () =>
      activeTags.value.length > 0 ||
      activeLevels.value.length > 0 ||
      activeFree.value,
  )

  const byTags = (item: WishlistItem) =>
    !activeTags.value.length ||
    activeTags.value.some((name) => item.tag?.includes(name))
  const byLevels = (item: WishlistItem) =>
    !activeLevels.value.length || activeLevels.value.includes(levelOf(item))
  const byFree = (item: WishlistItem) => !activeFree.value || isFree(item)
  const matches = (item: WishlistItem) =>
    byTags(item) && byLevels(item) && byFree(item)

  // How many wishes a chip would show together with the other groups'
  // picks (its own group is left out, as picks in a group add up)
  const counts = computed(() => {
    const all = options.items.value
    const notTags = all.filter((item) => byLevels(item) && byFree(item))
    const notLevels = all.filter((item) => byTags(item) && byFree(item))
    const notFree = all.filter((item) => byTags(item) && byLevels(item))
    return {
      all: all.length,
      shown: all.filter(matches).length,
      free: notFree.filter(isFree).length,
      level: Object.fromEntries(
        WISHLIST_LEVELS.map((level) => [
          level,
          notLevels.filter((item) => levelOf(item) === level).length,
        ]),
      ) as Record<number, number>,
      tag: Object.fromEntries(
        tagOptions.value.map((name) => [
          name,
          notTags.filter((item) => item.tag?.includes(name)).length,
        ]),
      ) as Record<string, number>,
    }
  })
  const activeCount = computed(
    () =>
      activeTags.value.length +
      activeLevels.value.length +
      (activeFree.value ? 1 : 0),
  )

  // Wishes without a price go last either way
  const compare = (a: WishlistItem, b: WishlistItem) => {
    if (sort.value === 'level') {
      return levelOf(b) - levelOf(a)
    }
    if (sort.value === 'cheap' || sort.value === 'expensive') {
      if (a.price == null || b.price == null) {
        return (a.price == null ? 1 : 0) - (b.price == null ? 1 : 0)
      }
      return sort.value === 'cheap' ? a.price - b.price : b.price - a.price
    }
    return 0
  }

  // Keeps the incoming order for equal wishes (Array.sort is stable)
  const apply = (list: WishlistItem[]) =>
    list.filter(matches).sort((a, b) => compare(a, b))

  const writeQuery = () => {
    router.replace({
      query: {
        ...route.query,
        tag: tags.value.length ? tags.value : undefined,
        level: levels.value.length ? levels.value.map(String) : undefined,
        free: free.value ? '1' : undefined,
        sort: sort.value === 'own' ? undefined : sort.value,
      },
    })
  }

  const readQuery = () => {
    tags.value = asList(route.query.tag)
    levels.value = asList(route.query.level)
      .map(Number)
      .filter((level) => (WISHLIST_LEVELS as readonly number[]).includes(level))
    free.value = route.query.free === '1'
    const querySort = route.query.sort
    sort.value = WISHLIST_SORTS.includes(querySort as WishlistSort)
      ? (querySort as WishlistSort)
      : 'own'
  }

  const toggle = <T>(list: Ref<T[]>, value: T) => {
    list.value = list.value.includes(value)
      ? list.value.filter((entry) => entry !== value)
      : [...list.value, value]
  }
  const toggleTag = (name: string) => {
    toggle(tags, name)
    writeQuery()
  }
  const toggleLevel = (level: number) => {
    toggle(levels, level)
    writeQuery()
  }
  const toggleFree = () => {
    free.value = !free.value
    writeQuery()
  }
  const setSort = (value: WishlistSort) => {
    sort.value = value
    writeQuery()
  }
  // Clears the filters; the order stays, it hides nothing
  const reset = () => {
    tags.value = []
    levels.value = []
    free.value = false
    writeQuery()
  }

  return {
    tags: activeTags,
    levels: activeLevels,
    free: activeFree,
    sort: readonly(sort),
    tagOptions,
    levelOptions,
    showLevels,
    showFree,
    showSort,
    showFilters,
    counts,
    filtered,
    activeCount,
    apply,
    readQuery,
    toggleTag,
    toggleLevel,
    toggleFree,
    setSort,
    reset,
  }
}

export type WishlistFilters = ReturnType<typeof useWishlistFilters>
