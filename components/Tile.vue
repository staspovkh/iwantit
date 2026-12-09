<script setup lang="ts">
defineEmits<{
  details: []
}>()
defineProps<{
  title?: string | null
  image?: string | null
  link?: string | null
  preload?: boolean
  disabled?: boolean
}>()
</script>
<template>
  <div class="flex flex-col h-full">
    <div class="relative">
      <Action
        class="w-full bg-white rounded-xl overflow-hidden"
        :to="link"
        :aria-label="title ?? undefined"
        tabindex="-1"
        @click="$emit('details')"
      >
        <!-- The title below names the item, so the picture is decorative -->
        <Image
          :class="[
            'flex-1 aspect-square',
            {
              'opacity-50 grayscale': disabled,
            },
          ]"
          :src="image"
          alt=""
          :preload="preload"
        />
      </Action>
      <slot name="image" />
      <div v-if="$slots.actions" class="absolute top-2 right-2">
        <slot name="actions" />
      </div>
    </div>
    <div class="flex flex-col flex-1 mt-3 text-sm">
      <div v-if="title" class="flex items-start gap-2">
        <Action :to="link" @click="$emit('details')">
          <span class="line-clamp-2">{{ title }}</span>
        </Action>
        <slot name="title" />
      </div>
      <slot />
      <div v-if="$slots.footer" class="mt-auto pt-2">
        <slot name="footer" />
      </div>
    </div>
  </div>
</template>
