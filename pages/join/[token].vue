<script setup lang="ts">
// Accept an invite to keep a list together
const route = useRoute()
const { t } = useI18n()
const { user, login } = useUser()
const toast = useToast()
const token = computed(() => String(route.params.token ?? ''))

type InviteInfo = {
  wishlist: string
  slug: string | null
  name: string | null
  inviter: string | null
  status: 'ok' | 'used' | 'expired' | 'full'
}

const { data: info, status } = await useFetch<{
  ok: boolean
  payload: InviteInfo | null
}>('/api/members/invite-info', {
  method: 'POST',
  body: { token },
  key: `invite-${token.value}`,
})
const invite = computed(() => info.value?.payload ?? null)
const accepting = ref(false)

const listPath = computed(() =>
  invite.value ? `/${invite.value.slug || invite.value.wishlist}` : '/',
)

const accept = async () => {
  if (!user.value) {
    // Back here after the Google round trip
    usePendingSave().set({ id: 'join', path: route.fullPath })
    await login()
    return
  }
  accepting.value = true
  try {
    const { ok } = await $fetch('/api/members/accept', {
      method: 'POST',
      body: { token: token.value },
    })
    if (ok) {
      // «Мої списки» now include this one
      clearNuxtState((key) => key.startsWith('entities-wishlist'))
      toast.success(t('members.joined'))
      await navigateTo(listPath.value)
    } else {
      toast.error(t('members.acceptError'))
    }
  } catch {
    toast.error(t('members.acceptError'))
  }
  accepting.value = false
}

onMounted(() => {
  const pending = usePendingSave().get()
  if (pending?.id === 'join') {
    usePendingSave().set(null)
  }
})

useHead({ title: t('members.joinTitle') })
</script>
<template>
  <div
    class="max-w-[480px] mx-auto mt-2 md:mt-8 p-7 md:p-10 card shadow-pop-lg text-center"
  >
    <div
      :class="[
        'flex items-center justify-center w-16 h-16 mx-auto mb-5',
        'bg-lavender border-2 border-ink rounded-[18px] shadow-pop-sm',
      ]"
    >
      <Icon name="ic:round-group-add" size="34" />
    </div>
    <template v-if="status === 'pending'">
      <p class="font-bold">{{ $t('global.loading') }}</p>
    </template>
    <template v-else-if="!invite">
      <h1 class="font-display font-bold text-2xl mb-2">
        {{ $t('members.notFound') }}
      </h1>
      <p class="text-ink-soft">{{ $t('members.notFoundText') }}</p>
    </template>
    <template v-else>
      <h1 class="font-display font-bold text-2xl/8 mb-3 break-words">
        {{
          invite.inviter
            ? $t('members.joinHeading', {
                name: invite.inviter,
                list: invite.name || '',
              })
            : $t('members.joinHeadingAnon', { list: invite.name || '' })
        }}
      </h1>
      <p v-if="invite.status === 'ok'" class="mb-6 text-ink-soft">
        {{ $t('members.joinText') }}
      </p>
      <p v-else class="mb-6 font-bold text-danger">
        {{ $t(`members.status.${invite.status}`) }}
      </p>
      <Action
        v-if="invite.status === 'ok'"
        button
        class="w-full"
        :disabled="accepting"
        @click="accept()"
      >
        {{ $t(user ? 'members.accept' : 'members.loginToAccept') }}
      </Action>
    </template>
  </div>
</template>
