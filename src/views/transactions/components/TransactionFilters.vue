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
import type { TransactionFilters, Category, Account } from '@/types'
import type { FilterField } from '@/composables/useFilters'

const { t } = useI18n()

interface Props {
  modelValue: TransactionFilters
  categories: Category[]
  accounts: Account[]
  searchQuery: string
}

const props = defineProps<Props>()

defineEmits<{
  'update:modelValue': [value: TransactionFilters]
  change: []
  search: [value: string]
}>()

const fields = computed<FilterField[]>(() => [
  { key: 'q', type: 'search', placeholder: t('transactions.searchPlaceholder') },
  {
    key: 'type',
    type: 'select',
    options: [
      { value: 'income', label: t('transactions.typeIncome') },
      { value: 'expense', label: t('transactions.typeExpense') },
      { value: 'transfer', label: t('transactions.typeTransfer') }
    ],
    placeholder: t('transactions.allTypes')
  },
  {
    key: 'category_id',
    type: 'select',
    options: props.categories.map(c => ({
      value: c.id,
      label: c.path || c.name,
      disabled: c.children && c.children.length > 0
    })),
    placeholder: t('transactions.allCategories')
  },
  { key: 'date_from', type: 'date', placeholder: '' },
  { key: 'date_to', type: 'date', placeholder: '' },
  {
    key: 'status',
    type: 'select',
    options: [
      { value: 'cleared', label: t('transactions.statusCleared') },
      { value: 'pending', label: t('transactions.statusPending') }
    ],
    placeholder: t('transactions.allStatus')
  },
  {
    key: 'account_id',
    type: 'select',
    options: props.accounts.map(a => ({ value: a.id, label: a.name })),
    placeholder: t('transactions.allAccounts')
  }
])
</script>
