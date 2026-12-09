<script lang="ts" setup>
import type { InputSelect, InputValue } from '~/types'
import Multiselect from '@vueform/multiselect'

const props = defineProps<InputSelect>()
const emit = defineEmits<{
  'update:value': [string | string[]]
}>()

const { t } = useI18n()
const {
  value: reactiveValue,
  fieldId,
  fieldName,
  errorMessage,
  handleBlur,
  handleChange,
  resetField,
} = useFormElement(props, 'select')
const multiselect = ref<InstanceType<typeof Multiselect>>()
const open = ref(false)

const selectModel = ref<string | string[]>('')
watch(
  () => props.mode,
  (mode) => {
    selectModel.value = mode === 'tags' ? [] : ''
  },
  { immediate: true },
)

const options = computed(() =>
  props.options?.map((option) => ({
    ...option,
    label: t(option.label),
  })),
)

const areValuesIdentical = (a?: InputValue, b?: InputValue) => {
  return Array.isArray(a) && Array.isArray(b) ? areArraysSimilar(a, b) : a === b
}

watch(
  () => props.value,
  (newVal) => {
    if (newVal) {
      if (!areValuesIdentical(newVal, reactiveValue.value)) {
        reactiveValue.value = newVal
      }
      if (!areValuesIdentical(newVal, selectModel.value)) {
        selectModel.value = newVal
      }
    }
  },
  { immediate: true },
)

const onChange = (value: string | string[]) => {
  handleChange(value, Boolean(value))
  emit(
    'update:value',
    Array.isArray(reactiveValue.value)
      ? reactiveValue.value
      : String(reactiveValue.value),
  )
}

const onOpen = () => {
  open.value = true
}

const onClose = () => {
  open.value = false
  handleBlur(undefined, true)
}

const multiselectClasses = computed(() => {
  const isOpen = open.value
  const isError = props.error && !open.value
  const isDisabled = props.disabled && !isError
  const isDefault = !isError && !isDisabled && !isOpen
  return {
    container:
      'relative w-full flex justify-end border-2 border-ink rounded-[14px] text-ink ' +
      (isDefault ? 'bg-white ' : '') +
      (isOpen ? 'bg-white shadow-pop-sm ' : '') +
      (isDisabled ? 'bg-bg-deep border-ink/40 ' : '') +
      (isError ? 'bg-pink/15 border-danger ' : ''),
    containerDisabled: '',
    containerOpen: '',
    containerOpenTop: '',
    containerActive: '',
    wrapper:
      'relative w-full min-h-11 flex items-center outline-none' +
      (props.disabled ? '' : ' cursor-pointer'),
    singleLabel:
      'flex items-center absolute inset-0 pl-4 pr-8 pointer-events-none',
    singleLabelText:
      'overflow-ellipsis overflow-hidden block text-ink whitespace-nowrap max-w-full',
    multipleLabel:
      'flex items-center absolute inset-0 pl-4 pr-8 pointer-events-none',
    tags: 'flex flex-wrap items-center gap-2 grow-1 shrink-1 px-3 py-2 text-ink',
    tag: '',
    tagDisabled: '',
    tagRemove: '',
    tagRemoveIcon: '',
    tagsSearchWrapper: 'grow-1 shrink-1 h-full relative',
    tagsSearch: 'absolute inset-0 w-full outline-none',
    tagsSearchCopy: 'inline-block h-px invisible w-full whitespace-pre-wrap',
    placeholder:
      'flex items-center absolute inset-0 pl-4 pr-8 leading-none pointer-events-none text-ink-muted/60',
    caret:
      'text-ink mr-3 ml-auto pointer-events-none transition-transform duration-150',
    clear: '',
    clearIcon: '',
    spinner: '',
    // A separate floating panel: same 2px ink border and radius as the
    // field, outer edges aligned with it, and the hard «Свято» shadow
    dropdown:
      'absolute -inset-x-0.5 z-20 overflow-auto scrollbar-fun max-h-[15rem] p-1.5 ' +
      'bg-white border-2 border-ink rounded-[14px] shadow-pop ' +
      (props.top ? 'bottom-full mb-2.5' : 'top-full mt-2.5'),
    dropdownTop: '',
    dropdownHidden: 'hidden',
    options: 'flex flex-col gap-0.5 p-0 list-none',
    optionsTop: '',
    option:
      'flex items-center justify-between gap-2 px-3 py-2 rounded-[10px] cursor-pointer ' +
      'after:h-2.5 after:w-1.5 after:-mt-0.5 after:mr-1 after:rotate-45',
    optionPointed: 'bg-bg text-ink',
    optionSelected:
      'bg-lavender font-bold text-ink after:border-b-2 after:border-r-2 after:border-ink',
    optionDisabled: 'text-ink/30 cursor-not-allowed',
    optionSelectedPointed:
      'bg-lavender font-bold text-ink after:border-b-2 after:border-r-2 after:border-ink',
    optionSelectedDisabled:
      'font-bold text-ink/30 cursor-not-allowed after:border-b-2 after:border-r-2',
    noOptions: 'px-4',
    noResults: 'px-3 py-2 text-ink-muted',
    fakeInput: 'sr-only',
    spacer: 'h-12 -my-0.5',
    assist: 'sr-only',
  }
})

const focusField = (preventScroll = false) => {
  if (
    multiselect.value &&
    'wrapper' in multiselect.value &&
    multiselect.value.wrapper instanceof HTMLElement
  ) {
    multiselect.value?.wrapper.focus({ preventScroll })
  }
}

defineExpose({
  select: (option: string) => {
    multiselect.value?.select(option)
  },
  fieldName,
  focusField,
  resetField,
})
</script>

<template>
  <InputTemplate v-bind="$props" :field-id="fieldId">
    <template #content-input>
      <Multiselect
        :id="fieldId"
        ref="multiselect"
        v-model="selectModel"
        :class="[
          'text-left font-medium outline-none select-none',
          {
            'md:max-w-[18.75rem]': inputSize === 'medium',
            'max-w-[13.5rem]': inputSize === 'small',
            'max-w-[10.5rem]': inputSize === 'tiny',
          },
        ]"
        :value="reactiveValue"
        :can-clear="false"
        :can-deselect="false"
        :open-direction="top ? 'top' : 'bottom'"
        :options="options"
        :required="required"
        :disabled="disabled"
        :placeholder="placeholder ? $t(placeholder) : undefined"
        :name="fieldName"
        :aria="{
          'aria-label': label ? $t(label) : label,
          'aria-disabled': disabled,
          'aria-invalid': !!errorMessage,
          'aria-errormessage':
            error && errorMessage ? `#${fieldId}-error` : undefined,
          'aria-multiselectable': null,
        }"
        :classes="multiselectClasses"
        :mode="mode"
        :searchable="searchable"
        :create-option="createOption"
        :no-results-text="$t('search.noresults')"
        native-support
        @change="onChange"
        @open="onOpen"
        @close="onClose"
      >
        <template #caret>
          <Icon
            :class="[
              multiselectClasses.caret,
              {
                'rotate-180': open,
              },
            ]"
            name="ic:baseline-keyboard-arrow-down"
          />
        </template>
        <template #tag="{ option, handleTagRemove, disabled }">
          <span
            :class="[
              'flex items-center gap-1 rounded-[10px] border-2 border-ink bg-lavender px-2 py-0.5 font-bold text-sm',
            ]"
            tabindex="-1"
            @keyup.enter="handleTagRemove(option, $event)"
          >
            <span>{{ option.label }}</span>
            <Action
              class="text-ink"
              icon="ic:outline-close"
              :title="$t('global.remove')"
              :disabled="disabled || option.disabled"
              @click.stop="handleTagRemove(option, $event)"
            />
          </span>
        </template>
      </Multiselect>
    </template>
    <slot />
  </InputTemplate>
</template>
