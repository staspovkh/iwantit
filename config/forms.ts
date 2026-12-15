import type { Input } from '~/types'
import { RESERVED_SLUGS, SLUG_PATTERN } from '~/utils/slug'

export const fields: Record<string, Input> = {
  name: {
    type: 'text',
    label: 'forms.name',
    required: true,
    minlength: 2,
  },
  slug: {
    type: 'text',
    label: 'forms.slug.label',
    caption: 'forms.slug.caption',
    minlength: 2,
    pattern: SLUG_PATTERN,
    notIn: RESERVED_SLUGS,
  },
  description: {
    type: 'textarea',
    label: 'forms.description',
  },
  picture: {
    type: 'text',
    label: 'forms.picture.label',
    placeholder: 'forms.picture.placeholder',
    inputmode: 'url',
  },
  // Cut the product out of its photo (server/utils/itemPicture.ts)
  picture_remove_background: {
    type: 'checkbox',
    label: 'forms.pictureRemoveBackground.label',
    caption: 'forms.pictureRemoveBackground.caption',
    value: false,
    fancy: true,
  },
  price: {
    type: 'text',
    label: 'forms.price',
    minlength: 1,
    maxlength: 10,
    inputmode: 'decimal',
    pattern: '[0-9]+([.,][0-9]{1,2})?',
  },
  currency: {
    type: 'select',
    label: 'forms.currency',
    options: [
      { value: 'UAH', label: 'грн (UAH)' },
      { value: 'USD', label: '$ (USD)' },
      { value: 'EUR', label: '€ (EUR)' },
      { value: 'GBP', label: '£ (GBP)' },
      { value: 'PLN', label: 'zł (PLN)' },
    ],
  },
  brand: {
    type: 'text',
    label: 'forms.brand',
    minlength: 2,
  },
  tag: {
    type: 'select',
    label: 'forms.tags',
    options: [],
    mode: 'tags',
    searchable: true,
    createOption: true,
    top: true,
  },
  link: {
    type: 'text',
    label: 'forms.link.label',
    placeholder: 'forms.link.placeholder',
    caption: 'forms.link.caption',
    inputmode: 'url',
    minlength: 2,
  },
  public: {
    type: 'checkbox',
    label: 'forms.public.label',
    caption: 'forms.public.caption',
    value: false,
    fancy: true,
  },
  profile: {
    type: 'select',
    label: 'profile.listOptions.label',
    options: [],
  },
  level: {
    type: 'select',
    label: 'forms.level',
    options: [
      { value: '0', label: 'wishlist.level.0' },
      { value: '1', label: 'wishlist.level.1' },
      { value: '2', label: 'wishlist.level.2' },
    ],
    segmented: true,
  },
  // One gift, several pieces, or a gift people chip in for
  // (utils/itemShares.ts)
  gift_kind: {
    type: 'select',
    label: 'forms.giftKind.label',
    options: [
      { value: 'one', label: 'forms.giftKind.one' },
      { value: 'many', label: 'forms.giftKind.many' },
      { value: 'group', label: 'forms.giftKind.group' },
    ],
    segmented: true,
  },
  quantity: {
    type: 'text',
    label: 'forms.quantity.label',
    caption: 'forms.quantity.caption',
    inputmode: 'numeric',
    maxlength: 3,
    pattern: '[0-9]{1,3}',
  },
  reserve: {
    type: 'text',
    label: 'forms.reserve.title',
    required: true,
    minlength: 2,
  },
  reserve_message: {
    type: 'textarea',
    label: 'forms.reserve.message',
  },
}
