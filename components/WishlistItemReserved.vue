<script setup lang="ts">
import type { WishlistItem } from '~/types/entities'

// Full-screen "done" step after a reservation
defineEmits<{ close: []; cancel: [] }>()
const props = defineProps<{ item?: WishlistItem }>()

const { user } = useUser()
// Texts by the kind of wish: reserve.done.*, reserve.many.done*, ...
const kind = computed(() => giftKind(props.item))
useScrollLock(computed(() => Boolean(props.item)))

const backRef = ref<{ $el: HTMLElement }>()
watch(
  () => props.item,
  (item) => {
    if (item) {
      nextTick(() => backRef.value?.$el?.focus())
    }
  },
)
</script>
<template>
  <section
    v-if="item"
    role="dialog"
    aria-modal="true"
    aria-labelledby="reserved-title"
    class="fixed inset-0 z-50 overflow-y-auto scrollbar-fun scrollbar-fun-light bg-primary text-white"
    @keydown.esc="$emit('close')"
  >
    <Confetti />
    <div
      class="relative min-h-full max-w-[520px] mx-auto px-5 py-12 flex flex-col items-center justify-center text-center"
    >
      <span
        :class="[
          'flex items-center justify-center w-24 h-24 bg-sun text-ink',
          'border-2 border-ink rounded-[28px] shadow-pop-lg -rotate-6',
        ]"
        aria-hidden="true"
      >
        <Icon name="ic:round-check" size="56" />
      </span>
      <h2
        id="reserved-title"
        class="mt-8 font-display font-bold text-[32px]/10 md:text-[44px]/[3.25rem]"
      >
        {{ $t('reserve.done.title') }}
      </h2>
      <p class="mt-3 text-lg/7 font-medium text-white/90">
        {{
          $t(
            kind === 'one' ? 'reserve.done.text' : `reserve.${kind}.doneText`,
            { name: item.name },
          )
        }}
      </p>
      <div
        v-if="!user"
        class="w-full mt-8 p-5 bg-paper text-ink border-2 border-ink rounded-[24px] shadow-pop-lg text-left"
      >
        <p class="font-display font-bold text-lg">
          {{ $t('reserve.done.loginTitle') }}
        </p>
        <p class="mt-1 text-ink-muted">{{ $t('reserve.done.loginText') }}</p>
        <LoginButton variant="sun" class="w-full mt-4" />
      </div>
      <Action
        ref="backRef"
        button
        secondary
        class="w-full mt-6"
        @click="$emit('close')"
      >
        {{ $t('reserve.done.back') }}
      </Action>
      <button
        type="button"
        class="mt-5 font-bold underline underline-offset-4 cursor-pointer hover:text-sun"
        @click="$emit('cancel')"
      >
        {{ $t(kind === 'group' ? 'shares.leave' : 'global.unreserve') }}
      </button>
    </div>
  </section>
</template>
