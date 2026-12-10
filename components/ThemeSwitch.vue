<script setup lang="ts">
// Footer switch: the phone's own theme, light or dark (composables/useTheme)
const { theme, themes } = useTheme()
const icons = {
  system: 'ic:outline-brightness-auto',
  light: 'ic:outline-light-mode',
  dark: 'ic:outline-dark-mode',
} as const
</script>
<template>
  <div
    role="radiogroup"
    :aria-label="$t('theme.label')"
    class="inline-flex gap-1 p-1 bg-paper border-2 border-ink rounded-[14px]"
  >
    <button
      v-for="option in themes"
      :key="option"
      type="button"
      role="radio"
      :aria-checked="theme === option"
      :aria-label="$t(`theme.${option}`)"
      :title="$t(`theme.${option}`)"
      :class="[
        'flex items-center justify-center w-9 h-9 rounded-[10px] cursor-pointer transition-colors',
        theme === option ? 'bg-ink text-paper' : 'text-ink hover:bg-bg-deep',
      ]"
      @click="theme = option"
    >
      <Icon :name="icons[option]" size="20" />
    </button>
  </div>
</template>
