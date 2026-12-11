import { z } from 'zod'
import type { HTMLElement } from 'node-html-parser'
import { parse } from 'node-html-parser'

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type MetaRecord = Record<string, any>

const bodySchema = z.object({
  url: z.string(),
  // Page markup sent by the bookmarklet from the user's own browser, for
  // shops whose pages the server can't fetch (bot protection)
  html: z.string().max(2_000_000).optional(),
})

const payloadSchema = z.object({
  name: z.string().optional(),
  description: z.string().optional(),
  picture: z.array(z.string()).optional(),
  price: z.number().optional(),
  currency: z.string().optional(),
  brand: z.string().optional(),
  link: z.string().optional(),
})

const jsonParse = (data: string, fallback = {}) => {
  try {
    return JSON.parse(data)
  } catch {
    return fallback
  }
}

const toText = (value: unknown): string | undefined => {
  if (typeof value === 'string') {
    return value.trim() || undefined
  }
  if (typeof value === 'number') {
    return String(value)
  }
  if (Array.isArray(value)) {
    return toText(value[0])
  }
  if (value && typeof value === 'object') {
    const record = value as MetaRecord
    return toText(record.url ?? record.name ?? record['@value'])
  }
  return undefined
}

const toPrice = (value: unknown): number | undefined => {
  const text = toText(value)?.replace(/\s/g, '').replace(',', '.')
  const price = text ? Number(text) : NaN
  return Number.isFinite(price) ? price : undefined
}

const isProduct = (item: MetaRecord) =>
  Array.isArray(item?.['@type'])
    ? item['@type'].includes('Product')
    : item?.['@type'] === 'Product'

const isProductGroup = (item: MetaRecord) =>
  Array.isArray(item?.['@type'])
    ? item['@type'].includes('ProductGroup')
    : item?.['@type'] === 'ProductGroup'

// JSON-LD can be a single object, an array, or an object with @graph.
// A ProductGroup keeps its products in hasVariant; they inherit its brand.
const flattenLD = (item: unknown): MetaRecord[] => {
  if (Array.isArray(item)) {
    return item.flatMap(flattenLD)
  }
  if (item && typeof item === 'object') {
    const record = item as MetaRecord
    const variants = flattenLD(record.hasVariant).map((variant) => ({
      ...variant,
      brand: variant.brand ?? record.brand,
    }))
    return [record, ...flattenLD(record['@graph']), ...variants]
  }
  return []
}

const normalizeUrl = (value: unknown) => {
  const text = toText(value)
  if (!text) {
    return undefined
  }
  try {
    const url = new URL(text)
    return `${url.host}${url.pathname}`.replace(/\/$/, '')
  } catch {
    return undefined
  }
}

// Prefer the product that describes the page itself (e.g. the selected
// variant of a ProductGroup), then any product, then the group.
const findProduct = (items: MetaRecord[], pageUrl: string) => {
  const page = normalizeUrl(pageUrl)
  const products = items.filter(isProduct)
  return (
    products.find((item) =>
      [item['@id'], item.url, item.offers?.url, item.offers?.[0]?.url].some(
        (value) => page && normalizeUrl(value) === page,
      ),
    ) ??
    products[0] ??
    items.find(isProductGroup)
  )
}

const getMetaContent = (html: HTMLElement, property: string) => {
  const content = html
    .querySelector(`meta[property="${property}"], meta[name="${property}"]`)
    ?.getAttribute('content')
    ?.trim()
  return content || undefined
}

const getItemProp = (html: HTMLElement, property: string) => {
  const itemProp = html.querySelector(
    `[itemtype="https://schema.org/Product"] [itemprop="${property}"]`,
  )
  return itemProp?.getAttribute('content') ?? itemProp?.textContent
}

const simplify = (value: string) =>
  value
    .toLowerCase()
    .replace(/^www\./, '')
    .replace(/[^\p{L}\p{N}]/gu, '')

// "That's Not My Giraffe | BritishBook" → "That's Not My Giraffe": drop a
// trailing part after | – — - when it is the shop's name or domain
const stripShopName = (name: string, html: HTMLElement, url: string) => {
  let host = ''
  try {
    host = new URL(url).hostname
  } catch {
    /* empty */
  }
  const shopNames = [
    getMetaContent(html, 'og:site_name'),
    host,
    host.split('.').slice(-2, -1)[0],
  ]
    .filter((value): value is string => Boolean(value))
    .map(simplify)
    .filter((value) => value.length > 2)

  const match = /^(.+?)\s+[|–—-]\s+([^|–—]+)$/.exec(name)
  if (match) {
    const suffix = simplify(match[2]!)
    if (
      suffix &&
      shopNames.some((shop) => suffix.includes(shop) || shop.includes(suffix))
    ) {
      return match[1]!.trim()
    }
  }
  return name
}

const getName = (html: HTMLElement, url: string, data?: MetaRecord) => {
  const name = toText(
    data?.name ??
      data?.title ??
      getMetaContent(html, 'og:title') ??
      getItemProp(html, 'name'),
  )
  return name ? stripShopName(name, html, url) : undefined
}
const getDescription = (html: HTMLElement, data?: MetaRecord) => {
  const description = toText(
    data?.description ?? getMetaContent(html, 'og:description'),
  )
  if (description) {
    // First three sentences; a dot inside a word (allo.ua, 3.5) is not an end
    return description
      .split(/(?<=[.!?])\s+/)
      .slice(0, 3)
      .join(' ')
      .trim()
  }

  return undefined
}
// Shops sometimes give a path ("/image/og.jpg" or "//cdn…") or plain http:
// make it a full https address, or the browser looks for it on our site or
// blocks it as mixed content
const absoluteImage = (image: string | undefined, pageUrl: string) => {
  if (!image) {
    return undefined
  }
  try {
    const absolute = new URL(image, pageUrl)
    if (absolute.protocol === 'http:') {
      absolute.protocol = 'https:'
    }
    return absolute.protocol === 'https:' ? absolute.toString() : undefined
  } catch {
    return undefined
  }
}

// The first real product photo, as a full https address. Some shops put
// their logo in og:image for every page (25union: /image/og-logo.jpg): a
// picture named «logo» is skipped for the next source. Microdata images are
// often <link itemprop="image" href>
const getImage = (html: HTMLElement, pageUrl: string, data?: MetaRecord) => {
  const itemImage = html.querySelector(
    '[itemtype$="schema.org/Product"] [itemprop="image"]',
  )
  const candidates = [
    getMetaContent(html, 'og:image'),
    getMetaContent(html, 'twitter:image'),
    getMetaContent(html, 'image'),
    data?.image,
    data?.thumbnailUrl,
    itemImage?.getAttribute('content') ??
      itemImage?.getAttribute('href') ??
      itemImage?.getAttribute('src'),
  ]
  for (const candidate of candidates) {
    const image = absoluteImage(toText(candidate), pageUrl)
    if (image && !/logo/i.test(new URL(image).pathname)) {
      return image
    }
  }
  return undefined
}
const getPrice = (html: HTMLElement, data?: MetaRecord) => {
  const price =
    data?.offers?.[0]?.price ??
    data?.offers?.price ??
    data?.offers?.lowPrice ??
    getMetaContent(html, 'product:price:amount') ??
    getMetaContent(html, 'product:price') ??
    getMetaContent(html, 'og:price:amount') ??
    getMetaContent(html, 'og:price') ??
    getItemProp(html, 'price')
  return toPrice(price)
}
const getCurrency = (html: HTMLElement, data?: MetaRecord) => {
  return toText(
    data?.offers?.[0]?.priceCurrency ??
      data?.offers?.priceCurrency ??
      getMetaContent(html, 'product:price:currency') ??
      getMetaContent(html, 'product:currency') ??
      getMetaContent(html, 'og:price:currency') ??
      getMetaContent(html, 'og:currency') ??
      getItemProp(html, 'priceCurrency'),
  )
}
const getBrand = (html: HTMLElement, data?: MetaRecord) => {
  return toText(
    data?.brand?.name ??
      data?.brand ??
      getMetaContent(html, 'product:brand') ??
      getMetaContent(html, 'og:brand') ??
      getMetaContent(html, 'twitter:brand') ??
      getMetaContent(html, 'brand') ??
      getItemProp(html, 'brand'),
  )
}

const parsePageHTML = (result: string, url: string) => {
  const html = parse(result, {
    parseNoneClosedTags: true,
  })
  const data = findProduct(
    html
      .querySelectorAll('script[type="application/ld+json"]')
      .flatMap((el) => flattenLD(jsonParse(el.innerHTML))),
    url,
  )

  const image = getImage(html, url, data)

  return payloadSchema.parse({
    name: getName(html, url, data),
    description: getDescription(html, data),
    picture: image ? [image] : undefined,
    price: getPrice(html, data),
    currency: getCurrency(html, data),
    brand: getBrand(html, data),
  })
}

const fetchPageHTML = async (url: string) => {
  try {
    const result = await $fetch<unknown>(url, { responseType: 'text' })
    return typeof result === 'string' ? result : undefined
  } catch {
    return undefined
  }
}

export default defineEventHandler(async (event) => {
  const { url, html } = await readValidatedBody(event, bodySchema.parse)

  // Use the markup we were given; otherwise try a plain fetch first, then a
  // headless browser for JS-rendered pages
  const renderPage = (url: string) => renderPageHTML(event, url)
  const handlers = html ? [async () => html] : [fetchPageHTML, renderPage]
  for (const handler of handlers) {
    const result = await handler(url)
    if (!result) {
      continue
    }
    const payload = parsePageHTML(result, url)
    if (Object.values(payload).some((value) => value !== undefined)) {
      return {
        ok: true,
        payload,
      }
    }
  }

  return {
    ok: false,
    payload: null,
  }
})
