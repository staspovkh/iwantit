export type InputValue = string | string[] | boolean

export type FormModel<T> = Record<keyof T, InputValue>

export type User = {
  id: string
  email?: string
  name?: string
  picture?: string
}

export interface InputTemplate {
  type:
    | 'textarea'
    | 'text'
    | 'email'
    | 'password'
    | 'number'
    | 'date'
    | 'tel'
    | 'checkbox'
    | 'radio'
    | 'select'
    | 'hidden'
    | 'tag'
  name?: string
  id?: string
  min?: string
  max?: string
  minlength?: number
  maxlength?: number
  pattern?: string
  // Values the field can't take, such as reserved list addresses
  notIn?: string[]
  caption?: string
  required?: boolean
  disabled?: boolean

  fieldId?: string
  label?: string
  placeholder?: string
  error?: boolean
  errorMessage?: string
  inputSize?: 'small' | 'medium' | 'tiny'
  // Takes half a row in a form, next to another half field
  half?: boolean
  // Left out of the form for now (e.g. depends on another field)
  skip?: boolean
}

export interface InputText extends InputTemplate {
  value?: string
  placeholder?: string
  inputmode?: 'text' | 'decimal' | 'numeric' | 'url' | 'email'
}

export interface InputCheckbox extends InputTemplate {
  value?: boolean
  fancy?: boolean
}

export interface InputSelect extends InputTemplate {
  value?: string | string[]
  options?: {
    label: string
    value: string
  }[]
  top?: boolean
  mode?: 'single' | 'multiple' | 'tags'
  searchable?: boolean
  createOption?: boolean
  // Render the options as a row of buttons instead of a dropdown
  segmented?: boolean
}

export type Input = InputText | InputCheckbox | InputSelect

export type FieldsExt = Record<string, Partial<Input> | undefined>

export interface Form {
  name: string
  model: Record<string, InputValue>
  fieldsExt?: FieldsExt
  id?: string
  buttonLabel?: string
  submitting?: boolean
  more?: string[]
  // The submit button sits in a sticky modal footer; set this for a form
  // rendered outside a modal
  inlineButton?: boolean
  // Fields stay visible but can't be used yet (e.g. while a link is read)
  disabled?: boolean
}

export type ActionMenuItem = {
  label: string
  icon?: string
  danger?: boolean
  hidden?: boolean
  // A choice of one (e.g. list order): a tick marks the current one
  checked?: boolean
  handler: () => void
}
