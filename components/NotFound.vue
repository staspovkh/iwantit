<script setup lang="ts">
withDefaults(defineProps<{ title?: string; text?: string; code?: number }>(), {
  code: 404,
})
const { user } = useUser()
</script>
<template>
  <section
    :class="[
      'max-w-[760px] mx-auto mt-2 md:mt-8 p-8 md:p-14 bg-sun',
      'border-2 border-ink rounded-[28px] md:rounded-[36px] shadow-pop-lg text-center',
    ]"
  >
    <p
      class="flex justify-center items-center gap-1 font-display font-extrabold text-[88px]/none md:text-[132px]/none"
      aria-hidden="true"
    >
      <template v-if="code === 404">
        <span>4</span>
        <span
          class="inline-block text-pink rotate-[14deg] [-webkit-text-stroke:3px_var(--color-ink)]"
          >0</span
        >
        <span>4</span>
      </template>
      <span v-else>{{ code }}</span>
    </p>
    <h1 class="mt-6 font-display font-bold text-2xl/8 md:text-[32px]/10">
      {{ title ?? $t('notFound.title') }}
    </h1>
    <p class="max-w-md mx-auto mt-3 text-ink-soft font-medium">
      {{ text ?? $t('notFound.text') }}
    </p>
    <div class="flex flex-wrap justify-center gap-3 mt-8">
      <Action button secondary to="/">{{ $t('notFound.home') }}</Action>
      <Action v-if="user" button to="/account">
        {{ $t('notFound.myLists') }}
      </Action>
      <ClientOnly v-else>
        <LoginButton />
      </ClientOnly>
    </div>
  </section>
</template>
