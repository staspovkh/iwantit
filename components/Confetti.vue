<script setup lang="ts">
// Decorative confetti scattered over a coloured panel
const pieces = [
  { x: 6, y: 12, r: 20, c: 'bg-sun', s: 'rect' },
  { x: 4, y: 70, r: -30, c: 'bg-pink', s: 'dot' },
  { x: 22, y: 88, r: 45, c: 'bg-mint', s: 'rect' },
  { x: 44, y: 6, r: 10, c: 'bg-peach', s: 'square' },
  { x: 58, y: 92, r: -15, c: 'bg-lavender', s: 'dot' },
  { x: 78, y: 10, r: 60, c: 'bg-sun', s: 'square' },
  { x: 94, y: 30, r: -40, c: 'bg-mint', s: 'dot' },
  { x: 92, y: 78, r: 25, c: 'bg-pink', s: 'rect' },
  { x: 10, y: 40, r: 70, c: 'bg-lavender', s: 'square' },
  { x: 88, y: 55, r: -10, c: 'bg-peach', s: 'rect' },
  { x: 74, y: 88, r: 35, c: 'bg-sun', s: 'dot' },
  { x: 28, y: 8, r: -55, c: 'bg-pink', s: 'square' },
]
</script>
<template>
  <div
    class="absolute inset-0 overflow-hidden pointer-events-none"
    aria-hidden="true"
  >
    <span
      v-for="(p, index) in pieces"
      :key="index"
      :class="[
        'absolute border-2 border-ink',
        p.c,
        {
          'w-6 h-3 rounded-[3px]': p.s === 'rect',
          'w-4 h-4 rounded-full': p.s === 'dot',
          'w-4 h-4 rounded-[4px]': p.s === 'square',
        },
      ]"
      :style="{
        left: `${p.x}%`,
        top: `${p.y}%`,
        transform: `rotate(${p.r}deg)`,
      }"
    />
  </div>
</template>
