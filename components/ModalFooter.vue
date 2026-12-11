<script setup lang="ts">
// The submit row of a form inside <Modal>: sticks to the bottom of the
// modal while the form scrolls. Put it last in the modal content, so that
// it can pull itself over the modal's bottom padding.
defineProps<{
  // Outside a modal (e.g. a form on its own page): a plain row
  inline?: boolean
}>()
</script>
<template>
  <div
    :class="[
      'flex justify-end gap-3',
      inline
        ? 'mt-6'
        : [
            'sticky bottom-0 z-10 -mx-5 md:-mx-8 -mb-5 md:-mb-6 mt-4',
            'px-5 md:px-8 py-4 md:py-5 bg-paper border-t-2 border-ink/10',
          ],
    ]"
  >
    <slot />
  </div>
</template>
