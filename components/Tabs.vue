<script setup lang="ts">
const emit = defineEmits<{ click: [number] }>()
const props = defineProps<{ names: string[]; selected?: number }>()

const selectedIndex = ref(props.selected ?? 0)
watch(
  () => props.selected,
  (value) => {
    selectedIndex.value = value ?? 0
  },
)
const handleClick = (index: number) => {
  selectedIndex.value = index
  emit('click', selectedIndex.value)
}
</script>
<template>
  <!-- One scrollable row of chips, so many tags don't push items down -->
  <div
    role="tablist"
    class="flex gap-2 overflow-x-auto max-w-full -mx-4 px-4 pb-1 [scrollbar-width:none]"
  >
    <button
      v-for="(name, index) in names"
      :key="name"
      type="button"
      role="tab"
      :aria-selected="selectedIndex === index"
      :class="[
        'shrink-0 px-4 py-2 rounded-full border text-sm font-semibold cursor-pointer transition-colors',
        {
          'bg-stone-800 border-stone-800 text-white': selectedIndex === index,
          'bg-white border-black/10 hover:border-black/30':
            selectedIndex !== index,
        },
      ]"
      @click="handleClick(index)"
    >
      {{ name }}
    </button>
  </div>
</template>
