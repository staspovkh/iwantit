<script setup lang="ts">
import type { Input } from '#components'
import type { Form, InputValue } from '~/types'

import { useForm } from 'vee-validate'
import { fields as fieldDefinitions } from '~/config/forms'

const emit = defineEmits<{
  submitted: [Form['model']]
  'update:model': [Form['model']]
}>()
const props = defineProps<Form>()

const fieldRef = ref<(typeof Input)[]>([])
const formId = computed(() => props.id || `form-${props.name}`)

const {
  values: rawValues,
  resetForm,
  validate,
  setFieldValue,
  errors: rawErrors,
} = useForm({
  initialValues: toRef(props, 'model'),
})
const values = computed(() =>
  'value' in rawValues
    ? rawValues.value
    : (rawValues as Record<string, InputValue>),
)
const errors = computed(
  () => rawErrors.value as Record<string, string | undefined>,
)

const keys = computed(() => Object.keys(props.model))
const allFields = computed(() =>
  keys.value
    .map((name) => ({
      ...fieldDefinitions[name],
      ...props.fieldsExt?.[name],
      name,
      value:
        Array.isArray(values.value[name]) ||
        typeof values.value[name] === 'boolean'
          ? values.value[name]
          : String(values.value[name] || ''),
      form: formId.value,
      error: Boolean(errors.value[name]),
      errorMessage: errors.value[name],
    }))
    .filter((field) => field.name),
)
// Fields listed in `more` go under a collapsible "More details" section
const fields = computed(() =>
  allFields.value.filter((field) => !props.more?.includes(field.name)),
)
const moreFields = computed(() =>
  allFields.value.filter((field) => props.more?.includes(field.name)),
)

const ready = computed(() =>
  allFields.value.every(
    (field) =>
      (!field.required || values.value[field.name]) &&
      !errors.value[field.name],
  ),
)

const validateForm = async () => (await validate()).valid

const updateFormModel = (newValues: Form['model']) => {
  Object.keys(newValues).forEach((key) => {
    const val = values.value[key]
    if (typeof val !== 'undefined') {
      // eslint-disable-next-line vue/no-mutating-props
      props.model[key] = val
    }
  })
}

watch(rawValues, (newValues) => {
  updateFormModel(newValues)
  emit('update:model', values.value)
})

watch(
  () => {
    return keys.value.reduce(
      (acc, key) => {
        acc[key] = props.model[key]
        return acc
      },
      {} as Form['model'],
    )
  },
  (newValues, oldValues) => {
    for (const [key, newVal] of Object.entries(newValues)) {
      const oldVal = oldValues[key]

      if (
        Array.isArray(newVal) && Array.isArray(oldVal)
          ? !areArraysSimilar(newVal, oldVal)
          : newVal !== oldVal && typeof newVal !== 'undefined'
      ) {
        setFieldValue(key, newVal, typeof oldVal !== 'undefined')
      }
    }
  },
)

const handleSubmit = () => {
  return validateForm().then((valid) => {
    if (valid) {
      updateFormModel(values.value)
      emit('submitted', values.value)
    }
    return valid
  })
}

const getField = (fieldName: string) => {
  for (const field of fieldRef.value) {
    if (field.fieldName === fieldName) {
      return field
    }
  }
  return undefined
}

const resetField = (fieldName: string) => getField(fieldName)?.resetField()

defineExpose({
  ready,
  validateForm,
  resetField,
  resetForm,
})
</script>
<template>
  <form
    :id="formId"
    :name="name"
    novalidate
    @submit.prevent="handleSubmit()"
    @reset.prevent="resetForm()"
  >
    <div class="grid grid-cols-2 gap-x-4">
      <template v-for="field in fields" :key="field.name">
        <FormField
          v-bind="field"
          ref="fieldRef"
          :class="[
            'mb-4 min-w-0',
            'half' in field && field.half ? 'col-span-1' : 'col-span-2',
          ]"
        >
          <template #action><slot :name="`${field.name}-action`" /></template>
        </FormField>
        <div v-if="$slots[`${field.name}-after`]" class="col-span-2">
          <slot :name="`${field.name}-after`" />
        </div>
      </template>
    </div>
    <details v-if="moreFields.length" class="group mb-1 open:mb-4">
      <summary
        :class="[
          'inline-flex items-center gap-2 group-open:mb-5 px-4 py-2.5 border-2 border-dashed border-ink rounded-[14px]',
          'font-bold text-primary cursor-pointer select-none list-none [&::-webkit-details-marker]:hidden',
          'hover:bg-bg group-open:border-solid',
        ]"
      >
        <Icon
          name="ic:round-plus"
          class="transition-transform group-open:rotate-45"
        />
        {{ $t('forms.more') }}
      </summary>
      <FormField
        v-for="field in moreFields"
        :key="field.name"
        v-bind="field"
        ref="fieldRef"
        class="mb-4"
      >
        <template #action><slot :name="`${field.name}-action`" /></template>
      </FormField>
    </details>
    <div
      v-if="buttonLabel"
      :class="
        stickyButton && [
          'sticky bottom-0 z-10 -mx-5 md:-mx-8 -mb-5 md:-mb-4',
          'px-5 md:px-8 py-3.5 md:py-3 bg-white border-t-2 border-ink/10',
        ]
      "
    >
      <Action
        button
        type="submit"
        class="w-full"
        :disabled="!ready || submitting || disabled"
      >
        <Icon
          v-if="submitting"
          name="ic:baseline-autorenew"
          class="animate-spin"
        />
        {{ $t(buttonLabel) }}
      </Action>
    </div>
    <slot />
  </form>
</template>
