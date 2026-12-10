<script setup lang="ts">
const props = defineProps<{
  to?: string | null
  icon?: string
  button?: boolean
  secondary?: boolean
  small?: boolean
  // Other button colours from the «Свято» palette
  variant?: 'sun' | 'danger' | 'icon'
}>()
const componentName = computed(() => {
  return props.to ? resolveComponent('NuxtLink') : 'button'
})
const buttonClass = computed(() => {
  if (props.variant === 'icon') return props.small ? 'btn-icon-sm' : 'btn-icon'
  if (!props.button) return ''
  if (props.variant === 'sun') return 'btn-sun'
  if (props.variant === 'danger') return 'btn-danger'
  return props.secondary ? 'btn-secondary' : 'btn-primary'
})
const isButton = computed(() => props.button || props.variant === 'icon')
const isExternal = computed(
  () =>
    typeof props.to === 'string' &&
    (props.to.search(/(^\/|^#)/g) === -1 ||
      /^tel/.test(props.to) ||
      /^mailto/.test(props.to)),
)
</script>
<template>
  <component
    :is="componentName"
    :to="to"
    :class="[
      buttonClass,
      {
        'btn-sm': button && small && variant !== 'icon',
        'cursor-pointer flex items-center gap-2 transition-colors': !isButton,
        'hover:text-primary disabled:opacity-30 disabled:pointer-events-none':
          !isButton,
      },
    ]"
    :target="isExternal ? '_blank' : undefined"
    :rel="isExternal ? 'noopener noreferrer' : undefined"
    :type="$attrs.type ?? (to ? undefined : 'button')"
  >
    <Icon v-if="icon" :name="icon" />
    <slot />
  </component>
</template>
