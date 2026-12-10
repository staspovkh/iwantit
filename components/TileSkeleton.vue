<script setup lang="ts">
// Placeholder for Tile while the page loads. It repeats Tile's boxes (same
// padding, line heights and footer), so the real tiles take exactly its place.
withDefaults(
  defineProps<{
    count?: number
    // A row of four square cells above the title (lists in «Мої списки»)
    media?: boolean
    // A round avatar and a short line above the title (people, questionnaires)
    avatar?: boolean
    // What sits under the title: badges, a line of small text or nothing
    meta?: 'badges' | 'text' | 'badge'
    // A line of small text under the header
    body?: boolean
  }>(),
  { count: 3, meta: 'text' },
)
</script>
<template>
  <div
    v-for="index in count"
    :key="index"
    class="flex flex-col p-4 bg-white/60 border-2 border-ink/15 rounded-[24px] animate-pulse"
    aria-hidden="true"
  >
    <div v-if="media" class="grid grid-cols-4 gap-2 mb-4">
      <span
        v-for="cell in 4"
        :key="cell"
        class="block aspect-square rounded-[12px] bg-bg-deep"
      />
    </div>
    <div class="flex items-start gap-3">
      <span v-if="avatar" class="w-12 h-12 shrink-0 rounded-full bg-bg-deep" />
      <div class="min-w-0 flex-1">
        <div v-if="avatar" class="flex items-center h-5">
          <span class="h-3 w-1/3 rounded-full bg-bg-deep" />
        </div>
        <div class="flex items-center h-7">
          <span class="h-5 w-2/3 rounded-full bg-bg-deep" />
        </div>
        <div v-if="meta === 'badges'" class="flex gap-2 mt-2">
          <span class="h-7 w-20 rounded-full bg-bg-deep" />
          <span class="h-7 w-24 rounded-full bg-bg-deep" />
        </div>
        <div v-else-if="meta === 'badge'" class="mt-1.5">
          <span class="block h-7 w-28 rounded-full bg-bg-deep" />
        </div>
        <div v-else class="flex items-center h-5 mt-1">
          <span class="h-3 w-1/4 rounded-full bg-bg-deep" />
        </div>
      </div>
    </div>
    <div v-if="body" class="flex items-center h-5 mt-3">
      <span class="h-3 w-3/4 rounded-full bg-bg-deep" />
    </div>
    <div class="flex gap-2 mt-auto pt-5">
      <span class="h-[46px] flex-1 rounded-[14px] bg-bg-deep" />
      <span class="w-[46px] h-[46px] rounded-[14px] bg-bg-deep" />
    </div>
  </div>
</template>
