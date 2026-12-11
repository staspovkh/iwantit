<script lang="ts" setup>
const props = withDefaults(
  defineProps<{
    src?: string | null
    srcset?: string
    sizes?: string
    format?: string
    alt?: string | null
    preload?: boolean
    loading?: 'lazy' | 'eager'
    width?: string | number
    height?: string | number
    fetchpriority?: 'high' | 'low' | 'auto'
    wrapperTag?: string
    fit?: 'cover' | 'contain'
    // A @nuxt/image provider for the photo only (the fallback icon is a
    // local file), with its quality and pixel densities
    provider?: 'cloudflare'
    quality?: number
    densities?: string
    // Extra provider options (Cloudflare: segment=foreground)
    modifiers?: Record<string, string>
  }>(),
  {
    alt: '',
    loading: 'lazy',
    wrapperTag: 'span',
    fit: 'cover',
  },
)

const errorLoading = ref(false)
const noImage = '/images/noimage.svg'

const emit = defineEmits<{ failed: [] }>()
const handleError = () => {
  errorLoading.value = true
  emit('failed')
}

const imageRef = ref()

watch(
  () => props.src,
  () => {
    imageRef.value?.$el.removeAttribute('data-error')
    errorLoading.value = false
  },
)

onMounted(() => {
  if (imageRef.value?.$el.getAttribute('data-error')) {
    handleError()
  }
})
</script>
<template>
  <component :is="wrapperTag" class="block overflow-hidden">
    <NuxtImg
      ref="imageRef"
      :class="[
        'block w-full h-full',
        fit === 'contain' ? 'object-contain' : 'object-cover',
      ]"
      :src="errorLoading ? noImage : src || noImage"
      :provider="errorLoading || !src ? undefined : provider"
      :quality="quality"
      :densities="densities"
      :modifiers="errorLoading || !src ? undefined : modifiers"
      :sizes="sizes"
      :format="format"
      :alt="alt ?? ''"
      :width="width"
      :height="height"
      :loading="loading"
      :preload="fetchpriority ? { fetchPriority: fetchpriority } : preload"
      :fetchpriority="fetchpriority ? fetchpriority : undefined"
      @error="handleError"
    />
    <slot />
  </component>
</template>
