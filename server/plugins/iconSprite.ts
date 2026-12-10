import { buildIconSprite } from '~/utils/iconSprite'
import { ICON_SYMBOLS } from '~/utils/iconSymbols'

// Puts the symbols of the icons this page uses into its HTML, so icons are
// drawn with the first paint and each icon's path is sent once
export default defineNitroPlugin((nitroApp) => {
  nitroApp.hooks.hook('render:html', (html) => {
    html.bodyPrepend.push(buildIconSprite(html.body.join(''), ICON_SYMBOLS))
  })
})
