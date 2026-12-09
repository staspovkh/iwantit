<script setup lang="ts">
defineProps<{ title?: string; text?: string }>()
const { user } = useUser()
</script>
<template>
  <div class="max-w-md mx-auto py-10 text-center">
    <div class="flex justify-center text-black/30">
      <Icon name="ic:outline-search-off" size="56" />
    </div>
    <h1 class="mt-4 text-2xl font-serif font-bold">
      {{ title ?? $t('notFound.title') }}
    </h1>
    <p class="mt-2 text-black/60">{{ text ?? $t('notFound.text') }}</p>
    <div class="flex flex-wrap justify-center gap-3 mt-8">
      <Action button secondary to="/">{{ $t('notFound.home') }}</Action>
      <Action v-if="user" button to="/account">
        {{ $t('notFound.myLists') }}
      </Action>
      <ClientOnly v-else>
        <LoginButton />
      </ClientOnly>
    </div>
  </div>
</template>
