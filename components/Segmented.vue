<script lang="ts" setup>
import type { InputSelect } from '~/types'

// A row of buttons for a short single choice, such as the wish level
const props = defineProps<InputSelect>()
const emit = defineEmits<{
  'update:value': [string]
}>()

const {
  value: reactiveValue,
  fieldId,
  fieldName,
  handleChange,
  resetField,
} = useFormElement(props, 'select')

watch(
  () => props.value,
  (newVal) => {
    if (typeof newVal === 'string' && newVal !== reactiveValue.value) {
      handleChange(newVal)
    }
  },
)

const buttons = ref<HTMLButtonElement[]>([])

const select = (value: string) => {
  handleChange(value)
  emit('update:value', value)
}

defineExpose({
  fieldName,
  focusField: (preventScroll = false) =>
    buttons.value[0]?.focus({ preventScroll }),
  resetField,
})
</script>

<template>
  <InputTemplate v-bind="$props" :field-id="fieldId">
    <template #content-input>
      <div
        :id="fieldId"
        role="group"
        :aria-label="label ? $t(label) : undefined"
        class="grid grid-cols-3 gap-2"
      >
        <button
          v-for="option in options"
          :key="option.value"
          ref="buttons"
          type="button"
          :aria-pressed="reactiveValue === option.value"
          :disabled="disabled"
          :class="[
            'px-2 py-2.5 rounded-[14px] border-2 border-ink font-bold text-sm/5',
            'cursor-pointer transition-colors',
            reactiveValue === option.value
              ? 'bg-ink text-paper'
              : 'bg-paper hover:bg-bg',
          ]"
          @click="select(option.value)"
        >
          {{ $t(option.label) }}
        </button>
      </div>
    </template>
    <slot />
  </InputTemplate>
</template>
