import { z } from 'zod'
import type { H3Event } from 'h3'
import type { SupabaseClient } from '@supabase/supabase-js'
import type { EntityType } from '~/types/entities'
import {
  entityPayloadSchema,
  entityTables,
  entityTypeSchema,
} from '~/types/entities'

const isValidUUID = (uuid: string) => {
  const uuidRegex =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
  return uuidRegex.test(uuid)
}

const getEntitySchema = (type: EntityType) =>
  entityPayloadSchema.shape[type].element

const getAllBodySchema = z.object({
  ids: z.array(z.string()).optional(),
  reservedBy: z.string().optional(),
  public: z.boolean().optional(),
  children: z.array(entityTypeSchema).optional(),
  filters: z
    .array(z.tuple([z.string(), z.enum(['in', 'eq']), z.unknown()]))
    .optional(),
})

// Lists the signed-in user co-owns
export const sharedWishlistIds = async (event: H3Event) => {
  const userId = event.context.supabase?.user?.id
  if (!userId) {
    return []
  }
  const { data } = await (event.context.supabase.client as SupabaseClient)
    .from('wishlist_member')
    .select('wishlist')
    .eq('user', userId)
  return (data ?? []).map((row: { wishlist: string }) => row.wishlist)
}

export const getEntities = async (
  event: H3Event,
  type?: string,
  body?: unknown,
) => {
  const {
    ids,
    reservedBy,
    public: ePublic,
    children,
    filters,
  } = getAllBodySchema.parse(body ?? {})
  const entityType = entityTypeSchema.parse(type)
  const entitySchema = getEntitySchema(entityType)
  const entityKeys = Object.keys(entitySchema.shape)

  const childrenData = (children ?? []).map((type) => ({
    type,
    table: entityTables[type],
    keys: Object.keys(getEntitySchema(type).shape),
  }))
  for (const child of childrenData) {
    entityKeys.push(`${child.table} (${child.keys.join(', ')})`)
  }

  const query = event.context.supabase.client
    .from(entityTables[entityType])
    .select(entityKeys.join(','))
    .order('order', { ascending: true })
    .order('created_at', { ascending: false })

  for (const child of childrenData) {
    query
      .order('order', { ascending: true, referencedTable: child.table })
      .order('created_at', {
        ascending: false,
        referencedTable: child.table,
      })
  }

  if (ids?.length) {
    query.in('id', ids)
  } else if (reservedBy) {
    query.eq('reserve', reservedBy)
  } else if (ePublic) {
    query.eq('public', true)
  } else if (entityType === 'wishlist') {
    // «Мої списки»: own lists and the ones I co-own
    const userId = event.context.supabase?.user?.id
    const shared = await sharedWishlistIds(event)
    query.or(
      [
        `user.eq.${userId}`,
        ...(shared.length ? [`id.in.(${shared.join(',')})`] : []),
      ].join(','),
    )
  } else {
    query.eq('user', event.context.supabase?.user?.id)
  }

  for (const filter of filters ?? []) {
    const [filterKey, operator, value] = filter
    query[operator](filterKey, value)
  }

  const { data, error } = await query

  if (!error && data) {
    const { data: parsedData } = z
      .array(entitySchema.merge(entityPayloadSchema.partial()))
      .safeParse(
        data.map((dataItem: Record<string, unknown>) => ({
          ...dataItem,
          ...childrenData.reduce(
            (acc, child) => ({
              ...acc,
              [child.type]: dataItem[child.table],
            }),
            {},
          ),
        })),
      )

    return {
      ok: Boolean(parsedData),
      payload: parsedData,
    }
  }

  return {
    ok: false,
    payload: [],
  }
}

const getBodySchema = z.object({
  id: z.string(),
  children: z.array(entityTypeSchema).optional(),
})

export const getEntity = async (
  event: H3Event,
  type?: string,
  body?: unknown,
) => {
  const { id, children } = getBodySchema.parse(body)
  const entityType = entityTypeSchema.parse(type)
  const entitySchema = getEntitySchema(entityType)
  const entityKeys = Object.keys(entitySchema.shape)

  const childrenData = (children ?? []).map((type) => ({
    type,
    table: entityTables[type],
    keys: Object.keys(getEntitySchema(type).shape),
  }))

  for (const child of childrenData) {
    entityKeys.push(`${child.table} (${child.keys.join(', ')})`)
  }

  const orConditions = [`slug.eq.${id}`]
  if (isValidUUID(id)) {
    orConditions.push(`id.eq.${id}`)
  }

  const query = event.context.supabase.client
    .from(entityTables[entityType])
    .select(entityKeys.join(','))
    .or(orConditions.join(','))

  for (const child of childrenData) {
    query
      .order('order', { ascending: true, referencedTable: child.table })
      .order('created_at', {
        ascending: false,
        referencedTable: child.table,
      })
  }

  const { data, error } = await query.single()

  // Row level security returns only lists the viewer may see: public,
  // own or co-owned
  if (!error && data) {
    const { data: parsedData } = entitySchema
      .merge(entityPayloadSchema.partial())
      .safeParse({
        ...data,
        ...childrenData.reduce(
          (acc, child) => ({
            ...acc,
            [child.type]: data[child.table],
          }),
          {},
        ),
      })
    return {
      ok: Boolean(parsedData),
      payload: parsedData,
    }
  }
  return {
    ok: false,
    payload: null,
    error,
  }
}

const addBodySchema = z.object({
  id: z.string().optional(),
})

const addDataValid = (data: { id?: string }) => {
  return Object.keys(data).length > (data.id ? 1 : 0)
}

export const addEntity = async (
  event: H3Event,
  type?: string,
  body?: unknown,
  skipUserCheck?: boolean,
) => {
  const entityType = entityTypeSchema.parse(type)
  const entitySchema = getEntitySchema(entityType).merge(addBodySchema)
  const bodySchema = entitySchema.or(z.array(entitySchema))
  const data = bodySchema.parse(body)

  if (
    Array.isArray(data)
      ? data.length && data.every(addDataValid)
      : addDataValid(data)
  ) {
    let query = event.context.supabase.client.from(entityTables[entityType])
    if ('id' in data && data.id) {
      const { id, ...rest } = data
      query = query.update(rest).eq('id', id)
      if (!skipUserCheck && entityType !== 'item') {
        query = query.eq('user', event.context.supabase.user.id)
      }
    } else {
      query = query.insert(data)
    }
    const result = await query.select()
    if (!result.error && result.data) {
      return {
        ok: true,
        payload: Array.isArray(result.data) ? result.data : [result.data],
      }
    }
  }

  return {
    ok: false,
    payload: null,
  }
}

const removeBodySchema = z.object({
  id: z.string(),
})

export const removeEntity = async (
  event: H3Event,
  type?: string,
  body?: unknown,
) => {
  const entityType = entityTypeSchema.parse(type)
  const { id } = removeBodySchema.parse(body)

  const query = event.context.supabase.client
    .from(entityTables[entityType])
    .delete()
    .eq('id', id)
  // Wishes: any editor of the list may delete them (checked by RLS)
  if (entityType !== 'item') {
    query.eq('user', event.context.supabase.user.id)
  }
  const { error } = await query

  if (error) {
    return {
      ok: false,
    }
  }

  return {
    ok: true,
  }
}
