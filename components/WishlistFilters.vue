<script setup lang="ts">
import type { ActionMenuItem } from '~/types'
import type { WishlistFilters } from '~/composables/useWishlistFilters'
import { WISHLIST_SORTS } from '~/composables/useWishlistFilters'

const props = defineProps<{ filters: WishlistFilters }>()
const { t } = useI18n()
const panelOpen = ref(false)

const sortMenu = computed<ActionMenuItem[]>(() =>
  WISHLIST_SORTS.map((value) => ({
    label: t(`filters.sort.${value}`),
    checked: props.filters.sort.value === value,
    handler: () => props.filters.setSort(value),
  })),
)

const countLabel = (count: number) =>
  t(`wishlist.count.${pluralIndex(count)}`, { count })

// A choice in the panel; one that would show nothing is off
const optionClass = (active: boolean, count: number) => [
  'chip inline-flex items-center gap-1.5',
  active
    ? 'chip-active shadow-pop-sm'
    : count
      ? 'hover:bg-bg-deep'
      : 'opacity-40 cursor-not-allowed',
]
// What is on, under the buttons: tap to take it off
const pickedClass = [
  'inline-flex items-center gap-1 pl-3 pr-2 py-1.5 rounded-[12px] border-2 border-ink',
  'bg-primary text-white font-bold text-sm/5 cursor-pointer',
]
</script>
<template>
  <div class="mb-6 md:mb-8">
    <div class="flex flex-wrap items-center gap-2">
      <button
        v-if="filters.showFilters.value"
        type="button"
        aria-haspopup="dialog"
        :class="[
          'chip inline-flex items-center gap-2 max-sm:px-3',
          filters.filtered.value ? 'shadow-pop-sm' : 'hover:bg-bg-deep',
        ]"
        @click="panelOpen = true"
      >
        <Icon name="ic:round-filter-list" size="20" />
        <!-- On a phone the buttons are icons only, so they and «N з M»
             fit in one row -->
        <span class="max-sm:sr-only">{{ $t('filters.label') }}</span>
        <span
          v-if="filters.activeCount.value"
          :class="[
            // As tall as the label line, so the button keeps its height
            'inline-flex items-center justify-center min-w-5 h-5 px-1',
            'rounded-full bg-primary text-white text-xs leading-none',
          ]"
        >
          {{ filters.activeCount.value }}
        </span>
      </button>
      <ActionMenu
        v-if="filters.showSort.value"
        :items="sortMenu"
        :label="$t('filters.sort.label')"
        :trigger-class="
          [
            'chip inline-flex items-center gap-1.5 max-sm:px-3',
            filters.sort.value === 'own' ? 'hover:bg-bg-deep' : 'shadow-pop-sm',
          ].join(' ')
        "
      >
        <template #trigger>
          <Icon name="ic:baseline-swap-vert" size="20" />
          <span class="max-sm:sr-only">
            {{ $t(`filters.sort.${filters.sort.value}`) }}
          </span>
        </template>
      </ActionMenu>
      <span
        v-if="filters.filtered.value"
        class="ml-auto font-bold text-sm text-ink-soft"
      >
        {{
          $t('filters.shown', {
            shown: filters.counts.value.shown,
            all: filters.counts.value.all,
          })
        }}
      </span>
    </div>

    <div
      v-if="filters.filtered.value"
      class="flex flex-wrap items-center gap-2 mt-3"
    >
      <button
        v-if="filters.free.value"
        type="button"
        :class="pickedClass"
        :aria-label="$t('filters.remove', { name: $t('filters.free') })"
        @click="filters.toggleFree()"
      >
        {{ $t('filters.free') }}
        <Icon name="ic:round-close" size="18" />
      </button>
      <button
        v-for="level in filters.levels.value"
        :key="`level-${level}`"
        type="button"
        :class="pickedClass"
        :aria-label="
          $t('filters.remove', { name: $t(`wishlist.level.${level}`) })
        "
        @click="filters.toggleLevel(level)"
      >
        <span class="flex" aria-hidden="true">
          <Icon
            v-for="index in level + 1"
            :key="index"
            name="ic:baseline-favorite"
            size="14"
          />
        </span>
        {{ $t(`wishlist.level.${level}`) }}
        <Icon name="ic:round-close" size="18" />
      </button>
      <button
        v-for="name in filters.tags.value"
        :key="`tag-${name}`"
        type="button"
        :class="pickedClass"
        :aria-label="$t('filters.remove', { name })"
        @click="filters.toggleTag(name)"
      >
        {{ name }}
        <Icon name="ic:round-close" size="18" />
      </button>
      <button
        type="button"
        class="px-2 py-1.5 font-bold text-sm underline underline-offset-4 hover:text-accent cursor-pointer"
        @click="filters.reset()"
      >
        {{ $t('filters.reset') }}
      </button>
    </div>

    <Modal title="filters.label" :open="panelOpen" @close="panelOpen = false">
      <div class="flex flex-col gap-6">
        <section v-if="filters.showFree.value">
          <h3 class="field-label mb-3">{{ $t('filters.status') }}</h3>
          <div class="flex flex-wrap gap-2">
            <button
              type="button"
              :aria-pressed="filters.free.value"
              :disabled="!filters.free.value && !filters.counts.value.free"
              :class="
                optionClass(filters.free.value, filters.counts.value.free)
              "
              @click="filters.toggleFree()"
            >
              {{ $t('filters.free') }}
              <span class="opacity-70">· {{ filters.counts.value.free }}</span>
            </button>
          </div>
        </section>

        <section v-if="filters.showLevels.value">
          <h3 class="field-label mb-3">{{ $t('forms.level') }}</h3>
          <div class="flex flex-wrap gap-2">
            <button
              v-for="level in filters.levelOptions.value"
              :key="level"
              type="button"
              :aria-pressed="filters.levels.value.includes(level)"
              :disabled="
                !filters.levels.value.includes(level) &&
                !filters.counts.value.level[level]
              "
              :class="
                optionClass(
                  filters.levels.value.includes(level),
                  filters.counts.value.level[level] ?? 0,
                )
              "
              @click="filters.toggleLevel(level)"
            >
              <span
                :class="[
                  'flex',
                  filters.levels.value.includes(level)
                    ? 'text-white'
                    : 'text-pink',
                ]"
                aria-hidden="true"
              >
                <Icon
                  v-for="index in level + 1"
                  :key="index"
                  name="ic:baseline-favorite"
                  size="16"
                />
              </span>
              {{ $t(`wishlist.level.${level}`) }}
              <span class="opacity-70">
                · {{ filters.counts.value.level[level] }}
              </span>
            </button>
          </div>
        </section>

        <section v-if="filters.tagOptions.value.length">
          <h3 class="field-label mb-3">{{ $t('filters.tags') }}</h3>
          <div class="flex flex-wrap gap-2">
            <button
              v-for="name in filters.tagOptions.value"
              :key="name"
              type="button"
              :aria-pressed="filters.tags.value.includes(name)"
              :disabled="
                !filters.tags.value.includes(name) &&
                !filters.counts.value.tag[name]
              "
              :class="
                optionClass(
                  filters.tags.value.includes(name),
                  filters.counts.value.tag[name] ?? 0,
                )
              "
              @click="filters.toggleTag(name)"
            >
              {{ name }}
              <span class="opacity-70">
                · {{ filters.counts.value.tag[name] }}
              </span>
            </button>
          </div>
        </section>
      </div>
      <ModalFooter>
        <Action
          v-if="filters.filtered.value"
          button
          secondary
          @click="filters.reset()"
        >
          {{ $t('filters.reset') }}
        </Action>
        <Action button class="max-sm:flex-1" @click="panelOpen = false">
          {{
            $t('filters.show', {
              items: countLabel(filters.counts.value.shown),
            })
          }}
        </Action>
      </ModalFooter>
    </Modal>
  </div>
</template>
