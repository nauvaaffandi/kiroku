<template>
  <FilterBar
    :modelValue="modelValue"
    :fields="fields"
    @update:modelValue="$emit('update:modelValue', $event)"
    @change="$emit('change')"
    @search="$emit('search', $event)"
  />
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { FilterBar } from '@/components/ui'
import { useI18n } from '@/locales'
import type { CategoryFilters } from '@/types'
import type { FilterField } from '@/composables/useFilters'

const { t } = useI18n()

interface Props {
  modelValue: CategoryFilters
  searchQuery: string
}

const props = defineProps<Props>()

defineEmits<{
  'update:modelValue': [value: CategoryFilters]
  change: []
  search: [value: string]
}>()

const fields = computed<FilterField[]>(() => [
  { key: 'q', type: 'search', placeholder: t('common.search') },
  {
    key: 'archived',
    type: 'select',
    options: [
      { value: '', label: t('common.all') },
      { value: 'false', label: t('categories.filterActive') || 'Active' },
      { value: 'true', label: t('categories.filterArchived') || 'Archived' }
    ],
    placeholder: t('common.status')
  }
])
</script>
