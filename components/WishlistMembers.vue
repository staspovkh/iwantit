<script setup lang="ts">
// «Співвласники»: who keeps the list with the owner, invites and leaving
const props = defineProps<{ wishlist: string }>()
const emit = defineEmits<{ left: [] }>()
const { t } = useI18n()
const { confirm } = useConfirm()
const { user } = useUser()
const { data, loading, load, invite, copy, revoke, remove } = useMembers(
  () => props.wishlist,
)

onMounted(() => load())

const people = computed(() => {
  if (!data.value) {
    return []
  }
  const members = data.value.members.map((member) => ({
    ...member,
    owner: false,
  }))
  return [{ ...data.value.owner, owner: true }, ...members]
})
const canInvite = computed(
  () =>
    data.value?.isOwner &&
    data.value.members.length + data.value.invites.length < data.value.max,
)
const expires = (date: string) =>
  new Intl.DateTimeFormat('uk', { day: 'numeric', month: 'long' }).format(
    new Date(date),
  )

const confirmRemove = async (person: { user: string; name: string | null }) => {
  const self = person.user === user.value?.id
  if (
    await confirm({
      title: self
        ? t('members.leaveTitle')
        : t('members.removeTitle', { name: person.name ?? '' }),
      message: t(self ? 'members.leaveText' : 'members.removeText'),
      confirmLabel: t(self ? 'members.leave' : 'global.remove'),
      danger: true,
    })
  ) {
    if (await remove(person.user)) {
      if (self) {
        emit('left')
      } else {
        load()
      }
    }
  }
}
</script>
<template>
  <div :class="{ 'opacity-60 pointer-events-none': loading }">
    <p class="mb-4 text-ink-soft font-medium">{{ $t('members.lead') }}</p>
    <ul v-if="data" class="grid gap-2 mb-5">
      <li
        v-for="person in people"
        :key="person.user"
        class="flex items-center gap-3 p-3 bg-paper border-2 border-ink rounded-[16px]"
      >
        <span
          :class="[
            'flex items-center justify-center w-10 h-10 shrink-0',
            'border-2 border-ink rounded-full font-display font-bold',
            person.owner ? 'bg-sun' : 'bg-lavender',
          ]"
          aria-hidden="true"
        >
          {{ (person.name || '?').charAt(0).toUpperCase() }}
        </span>
        <div class="min-w-0 flex-1">
          <p class="font-bold break-words">
            {{ person.name || $t('members.noName') }}
            <span v-if="person.user === user?.id" class="text-ink-muted">
              {{ $t('members.you') }}
            </span>
          </p>
          <p class="text-sm text-ink-muted">
            {{ $t(person.owner ? 'members.owner' : 'members.coOwner') }}
          </p>
        </div>
        <Action
          v-if="!person.owner && (data.isOwner || person.user === user?.id)"
          variant="icon"
          :icon="
            person.user === user?.id ? 'ic:round-logout' : 'ic:round-close'
          "
          :aria-label="
            $t(person.user === user?.id ? 'members.leave' : 'global.remove')
          "
          @click="confirmRemove(person)"
        />
      </li>
      <li v-if="!data.members.length" class="text-sm text-ink-muted">
        {{ $t('members.none') }}
      </li>
    </ul>
    <ul v-else class="grid gap-2 mb-5">
      <RowSkeleton :count="2" round :trailing="false" />
    </ul>
    <template v-if="data?.isOwner">
      <div v-if="data.invites.length" class="mb-5">
        <p class="field-label mb-2">{{ $t('members.invites') }}</p>
        <ul class="grid gap-2">
          <li
            v-for="item in data.invites"
            :key="item.token"
            class="flex items-center gap-2 p-3 bg-bg border-2 border-dashed border-ink rounded-[16px]"
          >
            <Icon name="ic:round-link" size="22" />
            <span class="flex-1 min-w-0 text-sm font-semibold">
              {{
                $t('members.inviteUntil', { date: expires(item.expires_at) })
              }}
            </span>
            <Action
              variant="icon"
              icon="ic:outline-content-copy"
              :aria-label="$t('members.copy')"
              @click="copy(item.token)"
            />
            <Action
              variant="icon"
              icon="ic:outline-delete"
              :aria-label="$t('members.revoke')"
              @click="revoke(item.token)"
            />
          </li>
        </ul>
      </div>
      <Action
        v-if="canInvite"
        button
        icon="ic:round-person-add"
        class="w-full"
        @click="invite()"
      >
        {{ $t('members.invite') }}
      </Action>
      <p v-else class="text-sm font-bold text-ink-muted">
        {{ $t('members.full') }}
      </p>
      <p class="mt-3 text-sm text-ink-muted">{{ $t('members.inviteHint') }}</p>
    </template>
  </div>
</template>
