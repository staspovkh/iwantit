// "3 499 грн", "25 $"; falls back to "<price> <currency>" for codes Intl
// doesn't know (the currency field used to be free text)
export const formatPrice = (
  price?: number | null,
  currency?: string | null,
) => {
  if (
    price === null ||
    price === undefined ||
    !Number.isFinite(Number(price))
  ) {
    return ''
  }
  const value = Number(price)
  const fractionDigits = value % 1 ? 2 : 0
  const number = new Intl.NumberFormat('uk-UA', {
    minimumFractionDigits: fractionDigits,
    maximumFractionDigits: fractionDigits,
  }).format(value)
  const code = (currency || 'UAH').trim().toUpperCase()
  if (code === 'UAH' || code === 'ГРН') {
    return `${number} грн`
  }
  try {
    return new Intl.NumberFormat('uk-UA', {
      style: 'currency',
      currency: code,
      currencyDisplay: 'narrowSymbol',
      minimumFractionDigits: fractionDigits,
      maximumFractionDigits: fractionDigits,
    }).format(value)
  } catch {
    return `${number} ${currency ?? ''}`.trim()
  }
}

// Ukrainian plural form index: 1 бажання / 2 бажання / 5 бажань
export const pluralIndex = (count: number) => {
  const mod10 = count % 10
  const mod100 = count % 100
  if (mod10 === 1 && mod100 !== 11) return 0
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return 1
  return 2
}

// Item pictures sit on one of these colours, picked by position
export const itemColors = [
  'bg-sun',
  'bg-pink',
  'bg-lavender',
  'bg-mint',
  'bg-peach',
] as const
export const itemColor = (index = 0) =>
  itemColors[
    ((index % itemColors.length) + itemColors.length) % itemColors.length
  ]

// "rozetka.com.ua" from a product link
export const shopName = (link?: string | null) => {
  if (!link) {
    return ''
  }
  try {
    return new URL(link).hostname.replace(/^www\./, '')
  } catch {
    return ''
  }
}
