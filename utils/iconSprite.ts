// Icons are <use href="#id"> pointing at symbols in one hidden <svg> sprite.
// The server inlines only the symbols a page's HTML uses (see
// server/plugins/iconSprite.ts); an icon shown later in the browser (a menu,
// a modal) adds its symbol when it isn't on the page yet. The symbol data
// (utils/iconSymbols.ts) is loaded in the browser only then.
export const SPRITE_ID = 'icon-sprite'

const USE_PATTERN = /href="#([\w-]+)"/g

export const buildIconSprite = (
  html: string,
  symbols: Record<string, string>,
) => {
  const ids = new Set(
    [...html.matchAll(USE_PATTERN)]
      .map(([, id]) => id)
      .filter((id): id is string => Boolean(id && symbols[id])),
  )
  return [
    `<svg id="${SPRITE_ID}" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"`,
    ' width="0" height="0" style="position:absolute;width:0;height:0;overflow:hidden">',
    [...ids].map((id) => symbols[id]).join(''),
    '</svg>',
  ].join('')
}

export const ensureIconSymbol = async (id: string) => {
  if (import.meta.server || document.getElementById(id)) {
    return
  }
  const { ICON_SYMBOLS } = await import('~/utils/iconSymbols')
  const symbol = ICON_SYMBOLS[id]
  if (!symbol) {
    if (import.meta.dev) {
      // eslint-disable-next-line no-console
      console.warn(`Icon "${id}" isn't in the sprite: run npm run icons`)
    }
    return
  }
  if (document.getElementById(id)) {
    return
  }
  let sprite = document.getElementById(SPRITE_ID)
  if (!sprite) {
    document.body.insertAdjacentHTML('beforeend', buildIconSprite('', {}))
    sprite = document.getElementById(SPRITE_ID)
  }
  sprite?.insertAdjacentHTML('beforeend', symbol)
}
