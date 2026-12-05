<template>
  <div class="transaction-filters">
    <div class="filter-row search-row">
      <BaseInput
        v-model="localQuery"
        type="search"
        :placeholder="t('transactions.searchPlaceholder')"
        @input="onSearch"
      />
    </div>

    <div class="filter-section">
      <div class="chip-group">
        <ChipButton
          v-for="opt in typeOptions"
          :key="opt.value"
          :value="opt.value"
          :label="opt.label"
          :active="modelValue.type === opt.value"
          @select="setFilter('type', $event)"
        />
      </div>
    </div>

    <div class="filter-section">
      <div class="chip-group">
        <ChipButton
          v-for="opt in statusOptions"
          :key="opt.value"
          :value="opt.value"
          :label="opt.label"
          :active="modelValue.status === opt.value"
          @select="setFilter('status', $event)"
        />
      </div>
    </div>

    <div class="filter-section">
      <div class="chip-group">
        <ChipButton
          v-for="acct in props.accounts"
          :key="acct.id"
          :value="acct.id"
          :label="acct.name"
          :active="modelValue.account_id === acct.id"
          @select="setFilter('account_id', $event)"
        />
      </div>
    </div>

    <div class="filter-section">
      <div class="chip-group">
        <ChipButton
          v-for="cat in leafCategories"
          :key="cat.id"
          :value="cat.id"
          :label="cat.path || cat.name"
          :active="modelValue.category_id === cat.id"
          @select="setFilter('category_id', $event)"
        />
      </div>
    </div>

    <div class="filter-row date-row">
      <BaseInput
        v-model="localFrom"
        type="date"
        :placeholder="t('transactions.filter.from')"
        @update:modelValue="setFilter('date_from', $event)"
      />
      <BaseInput
        v-model="localTo"
        type="date"
        :placeholder="t('transactions.filter.to')"
        @update:modelValue="setFilter('date_to', $event)"
      />
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { BaseInput } from '@/components/ui'
import ChipButton from './ChipButton.vue'
import { useI18n } from '@/locales'
import type { TransactionFilters, Category, Account } from '@/types'

const { t } = useI18n()

interface Props {
  modelValue: TransactionFilters
  categories: Category[]
  accounts: Account[]
  searchQuery: string
}

const props = defineProps<Props>()

const emit = defineEmits<{
  'update:modelValue': [value: TransactionFilters]
  change: []
  search: [value: string]
}>()

const localQuery = ref(props.searchQuery)
const localFrom = ref(props.modelValue.date_from ?? '')
const localTo = ref(props.modelValue.date_to ?? '')

const typeOptions = [
  { value: 'income', label: t('transactions.typeIncome') },
  { value: 'expense', label: t('transactions.typeExpense') },
  { value: 'transfer', label: t('transactions.typeTransfer') }
]

const statusOptions = [
  { value: 'cleared', label: t('transactions.statusCleared') },
  { value: 'pending', label: t('transactions.statusPending') }
]

const leafCategories = computed(() =>
  props.categories.filter((c) => !c.children || c.children.length === 0)
)

watch(() => props.searchQuery, (v) => { localQuery.value = v })

function setFilter(key: string, value: string) {
  const next = { ...props.modelValue, [key]: value }
  emit('update:modelValue', next)
  emit('change')
}

function onSearch(event: Event) {
  const target = event.target as HTMLInputElement
  emit('search', target.value)
}
</script>

<style scoped>
@reference "tailwindcss";

.transaction-filters {
  @apply w-full flex flex-col gap-3;
}

.filter-row {
  @apply flex flex-col gap-2 md:flex-row md:items-center;
}

.search-row {
  @apply flex flex-col gap-2;
}

.filter-section {
  @apply w-full;
}

.chip-group {
  @apply flex flex-wrap gap-2;
}

.filter-row .chip-group {
  @apply flex-wrap;
}

.date-row {
  @apply gap-2;
}
</style>
