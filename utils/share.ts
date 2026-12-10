// What a phone passes to /my/add: the Android share target (title, text, url
// from the web app manifest) and the iOS shortcut (text). Shop apps rarely
// fill `url`: most put the link inside `text`, often after the product name,
// e.g. «Навушники Sony WH-1000XM5 https://rozetka.com.ua/…/p123/»
export type SharedInput = { url: string; name?: string }

const URL_PATTERN = /https?:\/\/[^\s<>"'«»]+/i

const findUrl = (value?: string) =>
  value?.match(URL_PATTERN)?.[0].replace(/[).,;:!?]+$/, '')

const queryText = (value: unknown) =>
  (Array.isArray(value) ? value[0] : value)?.toString().trim() || undefined

export const readSharedInput = (
  query: Record<string, unknown>,
): SharedInput | undefined => {
  const title = queryText(query.title)
  const text = queryText(query.text)
  const url = queryText(query.url)
  if (!title && !text && !url) {
    return undefined
  }
  const link = findUrl(url) || findUrl(text) || findUrl(title) || ''
  // The words around the link (usually the product name) are the fallback
  // name, for when the shop's page can't be read
  const words = (value?: string) =>
    value
      ?.replace(URL_PATTERN, ' ')
      .replace(/\s+/g, ' ')
      .replace(/[\s(:,—-]+$/, '')
      .trim()
      .slice(0, 200) || undefined
  return { url: link, name: words(title) || words(text) }
}
