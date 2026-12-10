import { z } from 'zod'
import { entityTables, entityTypeSchema } from '~/types/entities'

const bodySchema = z.object({
  list: z.array(
    z.object({
      id: z.string(),
      order: z.number(),
    }),
  ),
})

export default defineEventHandler(async (event) => {
  const entity = entityTypeSchema.parse(event.context.params?.entity)
  const { list } = await readValidatedBody(event, bodySchema.parse)

  // Plain updates: an upsert also runs the insert policy, which rejects
  // rows that only carry id and order
  const results = await Promise.all(
    list.map(({ id, order }) =>
      event.context.supabase.client
        .from(entityTables[entity])
        .update({ order })
        .eq('id', id),
    ),
  )

  if (results.some((result) => result.error)) {
    return {
      ok: false,
    }
  }

  return {
    ok: true,
  }
})
