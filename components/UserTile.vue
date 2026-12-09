<script setup lang="ts">
import type { User } from '~/types'

defineProps<{ user: User }>()
</script>
<template>
  <Action
    :to="`/account`"
    class="flex items-center gap-2"
    :aria-label="user.name || user.email"
  >
    <Image
      class="w-6 h-6 shrink-0 rounded-full bg-amber-100"
      :src="user.picture"
      sizes="sm:24"
    />
    <span class="hidden sm:inline font-semibold text-base/normal">
      {{ user.name || user.email }}
    </span>
  </Action>
</template>
