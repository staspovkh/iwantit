import { z } from 'zod'
import type { HTMLElement } from 'node-html-parser'
import { parse } from 'node-html-parser'

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type MetaRecord = Record<string, any>

const bodySchema = z.object({
  url: z.string(),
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

// JSON-LD can be a single object, an array, or an object with @graph
const flattenLD = (item: unknown): MetaRecord[] => {
  if (Array.isArray(item)) {
    return item.flatMap(flattenLD)
  }
  if (item && typeof item === 'object') {
    const record = item as MetaRecord
    return [record, ...flattenLD(record['@graph'])]
  }
  return []
}

const getMetaContent = (html: HTMLElement, property: string) => {
  return html
    .querySelector(`meta[property="${property}"]`)
    ?.getAttribute('content')
}

const getItemProp = (html: HTMLElement, property: string) => {
  const itemProp = html.querySelector(
    `[itemtype="https://schema.org/Product"] [itemprop="${property}"]`,
  )
  return itemProp?.getAttribute('content') ?? itemProp?.textContent
}

const getName = (html: HTMLElement, data?: MetaRecord) => {
  return toText(
    data?.name ??
      data?.title ??
      getMetaContent(html, 'og:title') ??
      getItemProp(html, 'name'),
  )
}
const getDescription = (html: HTMLElement, data?: MetaRecord) => {
  const description = toText(
    data?.description ?? getMetaContent(html, 'og:description'),
  )
  if (description) {
    const match = RegExp(/([^.!?]*[.!?]){1,3}/).exec(description)
    return match ? match[0].trim() : description.trim()
  }

  return undefined
}
const getImage = (html: HTMLElement, data?: MetaRecord) => {
  return toText(
    getMetaContent(html, 'og:image') ??
      getMetaContent(html, 'twitter:image') ??
      getMetaContent(html, 'image') ??
      data?.image ??
      data?.thumbnailUrl ??
      getItemProp(html, 'image'),
  )
}
const getPrice = (html: HTMLElement, data?: MetaRecord) => {
  const price =
    data?.offers?.[0]?.price ??
    data?.offers?.price ??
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

const parsePageHTML = (result: string) => {
  const html = parse(result, {
    parseNoneClosedTags: true,
  })
  const data = html
    .querySelectorAll('script[type="application/ld+json"]')
    .flatMap((el) => flattenLD(jsonParse(el.innerHTML)))
    .find(isProduct)

  const image = getImage(html, data)

  return payloadSchema.parse({
    name: getName(html, data),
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

const scrapPageHTML = async (url: string) => {
  try {
    const { page } = await hubBrowser()
    await page.goto(url, { waitUntil: 'domcontentloaded' })
    const result = await page.content()
    return result
  } catch (err) {
    console.error('Hub browser failed to load the page', err)
  }

  return undefined
}

export default defineEventHandler(async (event) => {
  const { url } = await readValidatedBody(event, bodySchema.parse)

  // Try a plain fetch first, then a headless browser for JS-rendered pages
  for (const handler of [fetchPageHTML, scrapPageHTML]) {
    const result = await handler(url)
    if (!result) {
      continue
    }
    const payload = parsePageHTML(result)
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
