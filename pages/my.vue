<script setup lang="ts">
const { user } = useUser()
const route = useRoute()
watch(user, () => {
  if (!user.value && !/\/my\/add\/?$/.test(route.path)) {
    const localePath = useLocalePath()
    return navigateTo(localePath({ name: 'index' }))
  }
})

definePageMeta({
  keepalive: true,
  middleware: [
    // /my/add stays open to guests: a link shared from a phone waits there
    // while they sign in (the page asks for it itself)
    (to) => {
      if (/\/my\/add\/?$/.test(to.path)) {
        return
      }
      const { user } = useUser()
      if (!user.value) {
        return navigateTo(useLocalePath()({ name: 'index' }))
      }
    },
  ],
})
</script>
<template>
  <div>
    <NuxtPage />
  </div>
</template>
