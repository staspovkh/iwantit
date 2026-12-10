<script setup lang="ts">
const emit = defineEmits<{ click: [number] }>()
const props = defineProps<{
  names: string[]
  selected?: number
  // Shown after the name: «Усі · 12»
  counts?: number[]
}>()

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
    :class="[
      'flex gap-2 overflow-x-auto -mx-4 px-4 md:-mx-8 md:px-8 scroll-px-4 md:scroll-px-8',
      'pt-1 pb-2 [scrollbar-width:none]',
    ]"
  >
    <button
      v-for="(name, index) in names"
      :key="name"
      type="button"
      role="tab"
      :aria-selected="selectedIndex === index"
      :class="[
        'chip',
        selectedIndex === index
          ? 'chip-active shadow-pop-sm'
          : 'hover:bg-bg-deep',
      ]"
      @click="handleClick(index)"
    >
      {{ name
      }}<template v-if="counts?.[index] !== undefined">
        <span :class="{ 'opacity-70': selectedIndex !== index }">
          · {{ counts[index] }}</span
        >
      </template>
    </button>
  </div>
</template>
