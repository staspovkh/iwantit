// "Add to wishlist" bookmarklet. It runs on the shop's page in the user's own
// browser, collects the markup the parser needs (meta tags and JSON-LD) and
// opens the app's /my/add page with it in the URL hash. The hash never reaches
// the server, and window.open is not limited by the shop's CSP or COOP.
const bookmarkletSource = (origin: string) =>
  `(()=>{` +
  `const d=document;` +
  `const t=d.createElement('title');t.textContent=d.title;` +
  `const s='meta[property],meta[name],meta[itemprop],` +
  `script[type="application/ld+json"]';` +
  `const h=t.outerHTML+[...d.querySelectorAll(s)]` +
  `.map(e=>e.outerHTML).join('');` +
  `const p=JSON.stringify({url:location.href,html:h});` +
  `window.open(${JSON.stringify(`${origin}/my/add#`)}+encodeURIComponent(p),` +
  `'_blank')` +
  `})()`

export const getBookmarklet = (origin: string) =>
  `javascript:${encodeURIComponent(bookmarkletSource(origin))}`

export type BookmarkletPayload = { url: string; html?: string }

export const readBookmarkletPayload = (
  hash: string,
): BookmarkletPayload | undefined => {
  try {
    const data = JSON.parse(decodeURIComponent(hash.replace(/^#/, '')))
    if (data && typeof data.url === 'string') {
      return {
        url: data.url,
        html: typeof data.html === 'string' ? data.html : undefined,
      }
    }
  } catch {
    /* empty */
  }
  return undefined
}
