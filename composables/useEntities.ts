import type { EntityType } from '~/types/entities'

export function useEntities<T extends { id: string; order?: number | null }>(
  type: EntityType,
  data?: Ref<T[]>,
  options?: {
    key?: string
    children?: string[]
    callback?: (_force?: boolean) => Promise<unknown>
  },
) {
  const { user } = useUser()
  const { t } = useI18n()
  const toast = useToast()

  const loading = ref(false)
  const entities = useState<T[]>(
    `entities-${type}-${options?.key ?? user.value?.id ?? 'guest'}`,
    () => [],
  )

  // Immediate, so data already there (e.g. a list rendered on the server)
  // shows at once; watchers don't fire during server rendering otherwise
  watch(
    () => data?.value,
    (newData) => {
      if (newData && (newData.length || entities.value.length)) {
        entities.value = newData
      }
    },
    { immediate: true },
  )

  const get = async (force?: boolean) => {
    if (!entities.value.length || force) {
      loading.value = true
      if (!data) {
        try {
          const { payload } = await $fetch(`/api/wishlist/${type}/all`, {
            method: 'POST',
            body: {
              children: options?.children,
            },
          })
          if (payload) {
            entities.value = payload as T[]
          }
        } catch {
          toast.error(t('errors.load'))
        }
      } else if (options?.callback) {
        await options.callback(force)
      }
      loading.value = false
    }
  }

  const update = (entity?: T) => {
    if (entity) {
      const entityIndex = entities.value.findIndex((e) => e.id === entity.id)
      if (typeof entityIndex === 'number' && entityIndex >= 0) {
        entities.value[entityIndex] = {
          ...entities.value[entityIndex],
          ...entity,
        }
      } else {
        entities.value = [entity, ...entities.value]
      }
    }
  }

  // Resolves to true when saved (or there was nothing to save), so a form
  // is closed only after a successful save
  const add = async (entity: Partial<T>, force?: boolean) => {
    let success = true
    const body = getEntityNewData(
      entity,
      entity.id ? entities.value?.find((e) => e.id === entity.id) : undefined,
    )
    if (body) {
      loading.value = true
      try {
        const result = await $fetch(`/api/wishlist/${type}/add`, {
          method: 'POST',
          body,
        })
        if (result.ok) {
          update(result.payload?.[0])
          if (force) {
            await get(true)
          }
        } else {
          success = false
        }
      } catch {
        success = false
      }
      loading.value = false
      if (!success) {
        toast.error(t('errors.save'))
      }
    }
    return success
  }

  const remove = async (id: string, force?: boolean) => {
    loading.value = true
    let success = false
    try {
      const result = await removeEntity(id, type)
      success = Boolean(result.ok)
    } catch {
      success = false
    }
    if (success) {
      entities.value = entities.value.filter((entity) => entity.id !== id)
      if (force) {
        await get(true)
      }
    } else {
      toast.error(t('errors.remove'))
    }
    loading.value = false
    return success
  }

  const sort = async (sortedEntities: T[], wait = false) => {
    loading.value = wait
    try {
      await sortEntities(entities, sortedEntities, type)
    } catch {
      toast.error(t('errors.save'))
    }
    loading.value = false
  }

  return {
    loading: computed(() => loading.value),
    entities: computed(() => entities.value),
    get,
    update,
    add,
    remove,
    sort,
  }
}
