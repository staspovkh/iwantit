<script setup lang="ts">
import type { NuxtError } from '#app'

const props = defineProps<{ error: NuxtError }>()
const { t } = useI18n()
const notFound = computed(() => props.error.statusCode === 404)

useSeoMeta({
  title: notFound.value ? t('notFound.pageTitle') : t('errors.title'),
})
</script>
<template>
  <NuxtLayout>
    <NotFound
      :title="notFound ? $t('notFound.pageTitle') : $t('errors.title')"
      :text="notFound ? $t('notFound.pageText') : $t('errors.text')"
      :code="error.statusCode || 500"
    />
  </NuxtLayout>
</template>
