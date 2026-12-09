import { removeEntity } from '~/server/utils/entity'
import { getItemPictures, removeStoredPictures } from '~/server/utils/pictures'

const pictureOwner = {
  item: 'id',
  wishlist: 'wishlist',
} as const

export default defineEventHandler(async (event) => {
  const entity = event.context.params?.entity
  const body = await readBody(event)
  // Deleting an item or a whole list: its uploaded photos go too
  const by = pictureOwner[entity as keyof typeof pictureOwner]
  const pictures = by ? await getItemPictures(event, body?.id, by) : []
  const result = await removeEntity(event, entity, body)
  if (result.ok && pictures.length) {
    await removeStoredPictures(event, pictures)
  }
  return result
})
