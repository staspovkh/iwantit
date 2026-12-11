import { isReservedSlug } from '~/utils/slug'
import { addEntity } from '~/server/utils/entity'
import { getItemPictures, removeStoredPictures } from '~/server/utils/pictures'
import { prepareItemPicture } from '~/server/utils/itemPicture'

const skipUserCheck = (type?: string, body?: Record<string, unknown>) => {
  if (type === 'item') {
    return Object.keys(body ?? {}).every((key) =>
      ['id', 'reserve', 'reserve_message'].includes(key),
    )
  }
  return false
}

export default defineEventHandler(async (event) => {
  const body = await readBody(event)
  if (body.tag) {
    body.tag = body.tag?.filter(Boolean)
    if (body.tag?.length) {
      const { payload: savedTags } = await getEntities(event, 'tag', {
        filters: [['name', 'in', body.tag]],
      })
      const newTagNames = body.tag.filter(
        (tagName: string) => !savedTags?.some((tag) => tag.name === tagName),
      )
      if (newTagNames.length) {
        const { payload: newTags } = await addEntity(
          event,
          'tag',
          newTagNames.map((name: string) => ({ name })),
        )
        savedTags?.push(...newTags)
      }
      body.tag = savedTags?.map((tag: { id: string }) => tag.id)
    } else {
      body.tag = undefined
    }
  }
  const entity = event.context.params?.entity
  if (entity === 'wishlist' && isReservedSlug(body.slug)) {
    return { ok: false, error: 'reserved_slug' }
  }
  // Our own square copy of the photo (server/utils/itemPicture.ts)
  if (entity === 'item' && Array.isArray(body.picture)) {
    body.picture = await prepareItemPicture(
      event,
      body.picture,
      body.picture_remove_background,
    )
  }
  // An owner's edit that changes the picture: remember the old one to delete
  const oldPictures =
    entity === 'item' && body.id && 'picture' in body
      ? await getItemPictures(event, body.id)
      : []
  const result = await addEntity(
    event,
    entity,
    body,
    skipUserCheck(entity, body),
  )
  if (result.ok && oldPictures.length) {
    await removeStoredPictures(event, oldPictures, body.picture ?? [])
  }
  return result
})
