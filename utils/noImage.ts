// Line icons for wishes without a photo («Свято»): 24×24, drawn with
// currentColor strokes. The icon is picked from the wish's name when a
// keyword fits, otherwise from a stable hash, so it never changes between
// renders.
export const NO_IMAGE_ICONS = {
  gift: [
    '<rect x="3" y="8" width="18" height="4" rx="1"/>',
    '<path d="M12 8v13"/>',
    '<path d="M19 12v7a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-7"/>',
    '<path d="M7.5 8a2.5 2.5 0 0 1 0-5C10 3 12 8 12 8s2-5 4.5-5a2.5 2.5 0 0 1 0 5"/>',
  ],
  head: [
    '<path d="M4 15v-3a8 8 0 0 1 16 0v3"/>',
    '<rect x="3" y="14" width="5" height="7" rx="2"/>',
    '<rect x="16" y="14" width="5" height="7" rx="2"/>',
  ],
  book: [
    '<path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z"/>',
    '<path d="M4 21V5"/>',
    '<path d="M8 7h7"/>',
    '<path d="M8 10h5"/>',
  ],
  mug: [
    '<path d="M5 8h11v8a4 4 0 0 1-4 4H9a4 4 0 0 1-4-4z"/>',
    '<path d="M16 10h2a2 2 0 0 1 0 4h-2"/>',
    '<path d="M8 3v2M11 3v2M14 3v2"/>',
  ],
  shoe: [
    '<path d="M3 17v-6l4-1 3 3 6 1 5 2v1z"/>',
    '<path d="M3 19h18"/>',
    '<path d="M9 11l1-2M12 12l1-2"/>',
  ],
  cam: [
    '<rect x="3" y="7" width="18" height="13" rx="2"/>',
    '<circle cx="12" cy="13.5" r="3.5"/>',
    '<path d="M8 7l1.5-3h5L16 7"/>',
  ],
  plant: [
    '<path d="M7 14h10l-1.5 7h-7z"/>',
    '<path d="M12 14V8"/>',
    '<path d="M12 9c0-3 2-5 5-5 0 3-2 5-5 5z"/>',
    '<path d="M12 11c0-2.5-2-4-4.5-4 0 2.5 2 4 4.5 4z"/>',
  ],
} as const

export type NoImageIcon = keyof typeof NO_IMAGE_ICONS

const KEYWORDS: [NoImageIcon, RegExp][] = [
  ['head', /навушн|гарнітур|headphone|earbud|airpods|колонк|speaker/i],
  ['book', /книг|book|комікс|роман|журнал|kindle/i],
  ['mug', /чашк|кружк|горнят|термос|mug|cup|кав|чай|coffee|tea/i],
  [
    'shoe',
    /кросів|кеди|взутт|черевик|туфл|чобот|shoe|sneaker|boot|nike|adidas/i,
  ],
  ['cam', /камер|фотоапарат|об'єктив|camera|lens|gopro|instax/i],
  ['plant', /рослин|вазон|квіт|горщик|plant|flower|сукулент/i],
  ['gift', /подарун|сертифікат|gift|voucher/i],
]
const ICONS = Object.keys(NO_IMAGE_ICONS) as NoImageIcon[]

const hash = (value: string) => {
  let result = 0
  for (const char of value) {
    const shifted = Math.imul(result, 31)
    result = (shifted + char.charCodeAt(0)) | 0
  }
  return Math.abs(result)
}

export const pickNoImageIcon = (
  name?: string | null,
  seed?: string | null,
): NoImageIcon => {
  const match = name && KEYWORDS.find(([, pattern]) => pattern.test(name))
  if (match) {
    return match[0]
  }
  return ICONS[hash(seed || name || '') % ICONS.length]!
}
