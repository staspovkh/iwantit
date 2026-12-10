<script setup lang="ts">
// Placeholder for the list page header (the yellow card): same paddings and
// line heights as the real one, with a kicker, title, counters and buttons.
</script>
<template>
  <div
    :class="[
      'mb-8 md:mb-10 p-5 sm:p-7 md:p-10 bg-white/60 border-2 border-ink/15',
      'rounded-[26px] md:rounded-[30px] animate-pulse',
    ]"
    aria-hidden="true"
  >
    <div class="flex flex-col md:flex-row md:items-end gap-5 md:gap-8">
      <div class="flex items-start gap-4 min-w-0 flex-1">
        <span
          class="max-sm:hidden w-16 h-16 shrink-0 rounded-full bg-bg-deep"
        />
        <div class="min-w-0 flex-1">
          <div class="flex items-center h-6">
            <span class="h-3.5 w-40 max-w-full rounded-full bg-bg-deep" />
          </div>
          <div class="flex items-center h-9 md:h-12">
            <span class="h-6 md:h-8 w-56 max-w-full rounded-full bg-bg-deep" />
          </div>
          <div class="flex gap-2 mt-3">
            <span class="h-8 w-24 rounded-full bg-bg-deep" />
          </div>
        </div>
      </div>
      <!-- A guest sees three buttons; on phones each takes a full row -->
      <div class="flex flex-wrap gap-2 sm:gap-3">
        <span
          v-for="width in ['sm:w-32', 'sm:w-36', 'sm:w-36']"
          :key="width"
          :class="['h-[52px] max-sm:w-full rounded-[16px] bg-bg-deep', width]"
        />
      </div>
    </div>
  </div>
</template>
