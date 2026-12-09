<script lang="ts" setup>
import type { InputCheckbox } from '~/types'

const props = withDefaults(defineProps<InputCheckbox>(), {
  value: false,
})
const emit = defineEmits<{
  error: [string]
  'update:checked': [boolean]
}>()

const {
  value: reactiveChecked,
  fieldId,
  fieldName,
  handleChange,
  errorMessage,
  resetField,
} = useFormElement<boolean>(props, 'checkbox')

const inputRef = ref<HTMLInputElement>()

const onChange = (event: Event) => {
  handleChange(event)
  emit('update:checked', reactiveChecked.value)
}

onActivated(() => {
  if (props.value !== reactiveChecked.value) {
    handleChange(props.value)
  }
})

const focusField = (preventScroll = false) =>
  inputRef.value?.focus({ preventScroll })

watch(
  () => props.value,
  (newValue) => {
    if (newValue !== reactiveChecked.value) {
      handleChange(newValue)
    }
  },
)

defineExpose({
  fieldName,
  focusField,
  resetField,
})
</script>

<template>
  <div class="relative">
    <label
      :class="[
        'flex gap-3 items-start',
        { 'cursor-pointer': !disabled, 'justify-between': fancy },
      ]"
    >
      <span v-if="fancy && label" class="font-bold self-center">
        <span v-if="required" class="text-error">* </span>
        {{ $t(label) }}
      </span>
      <input
        :id="fieldId"
        ref="inputRef"
        class="peer absolute opacity-0 h-0 w-0"
        type="checkbox"
        :role="fancy ? 'switch' : undefined"
        :name="name"
        :checked="reactiveChecked"
        :disabled="disabled"
        :required="required"
        :aria-label="label ? $t(label) : undefined"
        :aria-checked="reactiveChecked"
        :aria-errormessage="errorMessage"
        @change="onChange"
      />
      <!-- Switch: one state label next to it instead of both ТАК and НІ -->
      <span
        v-if="fancy"
        :class="[
          'flex items-center gap-2 text-sm',
          'font-semibold rounded-full peer-focus-visible:ring-2 peer-focus-visible:ring-sky-500',
        ]"
      >
        <span
          :class="[
            'relative inline-flex w-11 h-6 shrink-0 rounded-full transition-colors',
            reactiveChecked ? 'bg-green-600' : 'bg-gray-300',
          ]"
        >
          <span
            :class="[
              'absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white shadow transition-transform',
              { 'translate-x-5': reactiveChecked },
            ]"
          />
        </span>
        <span class="min-w-[5.5rem]">
          {{ $t(reactiveChecked ? 'forms.state.on' : 'forms.state.off') }}
        </span>
      </span>
      <template v-else>
        <div
          :class="[
            'flex w-6 h-6 min-w-[1.5rem] items-center justify-center border-2 rounded',
            {
              'bg-light-100 border-black/70':
                !reactiveChecked && !disabled && !error,
              'bg-black/70 border-transparent text-white':
                reactiveChecked && !disabled && !error,
              'bg-black/10 border-black/30':
                disabled && !reactiveChecked && !error,
              'bg-black/10 border-transparent':
                disabled && reactiveChecked && !error,
              'border-error': error,
            },
          ]"
        >
          <Icon
            name="ic:outline-check"
            :class="{
              'text-transparent': !reactiveChecked,
              'text-light-100': reactiveChecked && !disabled,
              'text-black/30': reactiveChecked && disabled,
            }"
          />
        </div>
        <span v-if="label" class="self-center font-bold">
          <span v-if="required" class="text-error">* </span>
          {{ $t(label) }}
        </span>
      </template>
    </label>
    <p v-if="caption" class="mt-2 text-sm text-black/60">{{ $t(caption) }}</p>
    <div v-if="error && errorMessage" class="mt-2 font-bold text-error ml-8">
      {{ errorMessage }}
    </div>
  </div>
</template>
