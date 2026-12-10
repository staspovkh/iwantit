<script lang="ts" setup>
import type { InputTemplate } from '~/types'

defineOptions({
  inheritAttrs: false,
})

const props = defineProps<InputTemplate>()

const inputClassName = computed(() => [
  'group relative px-4 py-2.5 flex items-center gap-3 border-2 rounded-[14px] transition-shadow',
  {
    'bg-paper border-ink focus-within:shadow-pop-sm':
      !props.error && !props.disabled,
    'bg-pink/15 border-danger': props.error,
    'bg-bg-deep border-ink/40 cursor-default': props.disabled,
    'md:max-w-[18.75rem]': props.inputSize === 'medium',
    'max-w-[13.5rem]': props.inputSize === 'small',
    'max-w-[10.5rem]': props.inputSize === 'tiny',
  },
])
</script>

<template>
  <div :class="$attrs.class">
    <label v-if="label" class="field-label mb-1.5" :for="fieldId">
      {{ $t(label) }}
      <span v-if="required" class="text-danger">*</span>
    </label>
    <slot name="content-input" :class-name="inputClassName" />
    <div
      v-if="error && errorMessage"
      class="mt-2 text-sm font-bold text-danger"
    >
      {{ errorMessage }}
    </div>
    <div v-if="caption" class="mt-2 text-sm text-ink-muted">
      {{ $t(caption) }}
    </div>
    <slot />
  </div>
</template>
