import { ICON_SYMBOLS } from '~/utils/iconSymbols'

// Icons are <use href="#id"> pointing at symbols in one hidden <svg> sprite.
// The server inlines only the symbols a page's HTML uses (see
// server/plugins/iconSprite.ts); an icon shown later in the browser (a menu,
// a modal) adds its symbol here when it isn't on the page yet.
export const SPRITE_ID = 'icon-sprite'

const USE_PATTERN = /href="#([\w-]+)"/g

export const buildIconSprite = (html: string) => {
  const ids = new Set(
    [...html.matchAll(USE_PATTERN)]
      .map(([, id]) => id)
      .filter((id): id is string => Boolean(id && ICON_SYMBOLS[id])),
  )
  const symbols = [...ids].map((id) => ICON_SYMBOLS[id]).join('')
  return [
    `<svg id="${SPRITE_ID}" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"`,
    ' width="0" height="0" style="position:absolute;width:0;height:0;overflow:hidden">',
    symbols,
    '</svg>',
  ].join('')
}

export const ensureIconSymbol = (id: string) => {
  const symbol = ICON_SYMBOLS[id]
  if (import.meta.server || !symbol || document.getElementById(id)) {
    return
  }
  let sprite = document.getElementById(SPRITE_ID)
  if (!sprite) {
    document.body.insertAdjacentHTML('beforeend', buildIconSprite(''))
    sprite = document.getElementById(SPRITE_ID)
  }
  sprite?.insertAdjacentHTML('beforeend', symbol)
}
