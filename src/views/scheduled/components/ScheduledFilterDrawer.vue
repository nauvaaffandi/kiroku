<template>
  <teleport to="body">
    <div v-if="isOpen" class="filter-backdrop open" @click="close" />

    <div
      v-if="isOpen"
      class="filter-panel open"
      @click.self="close"
    >
      <button
        type="button"
        class="filter-close"
        :aria-label="t('common.close')"
        @click="close"
      >
        <XIcon />
      </button>

      <div class="filter-body">
        <h2 class="filter-title">{{ t('common.filters') }}</h2>

        <ScheduledFilters
          v-model="draftFilters"
          :searchQuery="draftSearch"
          @change="onChange"
          @search="onSearch"
        />

        <div class="filter-footer">
          <BaseButton
            variant="secondary"
            size="sm"
            @click="close"
          >
            {{ t('common.cancel') }}
          </BaseButton>
          <BaseButton
            variant="primary"
            size="sm"
            @click="submit"
          >
            {{ t('common.apply') }}
          </BaseButton>
        </div>
      </div>
    </div>
  </teleport>
</template>

<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import { BaseButton } from '@/components/ui'
import { useI18n } from '@/locales'
import type { ScheduledFilters as ScheduledFiltersType } from '@/types'
import ScheduledFilters from './ScheduledFilters.vue'
import XIcon from '@/components/icons/XIcon.vue'

const props = defineProps<{
  modelValue: boolean
  filters: ScheduledFiltersType
  searchQuery: string
}>()

const emit = defineEmits<{
  'update:modelValue': [value: boolean]
  apply: [filters: ScheduledFiltersType, search: string]
}>()

const { t } = useI18n()

const isOpen = computed({
  get: () => props.modelValue,
  set: (val) => emit('update:modelValue', val)
})

const draftFilters = ref<ScheduledFiltersType>({ ...props.filters })
const draftSearch = ref(props.searchQuery)

watch(
  () => props.modelValue,
  (val) => {
    if (val) {
      draftFilters.value = { ...props.filters }
      draftSearch.value = props.searchQuery
    }
  }
)

const close = () => {
  isOpen.value = false
}

const onChange = () => {
  // draft only; applied on submit
}

const onSearch = (value: string) => {
  draftSearch.value = value
}

const submit = () => {
  emit('apply', { ...draftFilters.value }, draftSearch.value)
  close()
}
</script>

<style scoped>
@reference "tailwindcss";

.filter-backdrop {
  @apply fixed inset-0 z-[511] bg-black/30 backdrop-blur-sm transition-opacity duration-200 ease-out opacity-0;
}

.filter-backdrop.open {
  @apply opacity-100;
}

.filter-panel {
  @apply fixed right-0 top-1/2 -translate-y-1/2 z-[512]
    w-full max-w-[80vw]
    h-[60vh] max-h-[60vh]
    rounded-bl-[var(--radius-lg)] rounded-tl-[var(--radius-lg)]
    bg-[var(--bg-card)] border-l border-[var(--border-primary)]
    flex flex-col overflow-hidden pointer-events-auto touch-pan-y
    dark:bg-[var(--bg-card)] dark:border-l-[var(--border-primary)]
    translate-x-full transition-transform duration-300 ease-in-out;
}

.filter-panel.open {
  @apply translate-x-0;
}

.filter-close {
  @apply absolute top-4 right-4 z-[513]
    inline-flex items-center justify-center p-2.5 rounded-[10px]
    text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)]
    transition-colors duration-120 ease-out
    dark:text-[var(--text-muted)] dark:hover:text-[var(--text-primary)] dark:hover:bg-[var(--bg-hover)]
    bg-transparent border-none cursor-pointer;
}

.filter-body {
  @apply flex-1 overflow-y-auto p-4 min-h-0;
}

.filter-title {
  @apply text-base font-semibold m-0 mb-4 text-[var(--text-primary)];
}

.filter-footer {
  @apply flex justify-end gap-2 pt-4 mt-4 border-t border-t-[var(--border-primary)] dark:border-t-[var(--border-primary)];
}
</style>
