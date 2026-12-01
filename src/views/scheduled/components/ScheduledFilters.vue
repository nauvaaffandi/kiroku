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
import type { ScheduledFilters } from '@/types'
import type { FilterField } from '@/composables/useFilters'

const { t } = useI18n()

interface Props {
  modelValue: ScheduledFilters
  searchQuery: string
}

const props = defineProps<Props>()

defineEmits<{
  'update:modelValue': [value: ScheduledFilters]
  change: []
  search: [value: string]
}>()

const fields = computed<FilterField[]>(() => [
  { key: 'q', type: 'search', placeholder: t('scheduled.searchPlaceholder') },
  {
    key: 'type',
    type: 'select',
    options: [
      { value: 'income', label: t('transactions.typeIncome') },
      { value: 'expense', label: t('transactions.typeExpense') },
      { value: 'transfer', label: t('transactions.typeTransfer') }
    ],
    placeholder: t('scheduled.allTypes')
  },
  {
    key: 'frequency',
    type: 'select',
    options: [
      { value: 'daily', label: t('scheduled.freqDaily') },
      { value: 'weekly', label: t('scheduled.freqWeekly') },
      { value: 'monthly', label: t('scheduled.freqMonthly') },
      { value: 'yearly', label: t('scheduled.freqYearly') },
      { value: 'custom', label: t('scheduled.freqCustom') }
    ],
    placeholder: t('scheduled.allFrequencies')
  },
  {
    key: 'active',
    type: 'select',
    options: [
      { value: '', label: t('scheduled.filterAll') },
      { value: 'true', label: t('scheduled.filterActive') },
      { value: 'false', label: t('scheduled.filterInactive') }
    ],
    placeholder: t('scheduled.allStatus')
  }
])
</script>
