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
import { ref, computed, onMounted } from 'vue'
import { FilterBar } from '@/components/ui'
import { useI18n } from '@/locales'
import { currencyRepository } from '@/repository'
import { useRepositoryProxy } from '@/composables/useRepositoryProxy'
import type { AccountFilters } from '@/types'
import type { FilterField } from '@/composables/useFilters'

const currencyRepo = useRepositoryProxy(currencyRepository, 'currency')
const currencies = ref<string[]>([])
const { t } = useI18n()

const fetchCurrencies = async () => {
  currencies.value = (await currencyRepo.findPicked()).map((c) => c.code)
}

onMounted(() => {
  fetchCurrencies()
})

const currencyOptions = computed(() => currencies.value.map(c => ({ value: c, label: c })))

interface Props {
  modelValue: AccountFilters
  searchQuery: string
}

const props = defineProps<Props>()

defineEmits<{
  'update:modelValue': [value: AccountFilters]
  change: []
  search: [value: string]
}>()

const fields = computed<FilterField[]>(() => [
  { key: 'q', type: 'search', placeholder: t('accounts.searchPlaceholder') },
  {
    key: 'type',
    type: 'select',
    options: [
      { value: 'cash', label: t('accounts.typeCash') },
      { value: 'bank', label: t('accounts.typeBank') },
      { value: 'credit_card', label: t('accounts.typeCreditCard') },
      { value: 'investment', label: t('accounts.typeInvestment') },
      { value: 'ewallet', label: t('accounts.typeEWallet') },
      { value: 'account-with-overdraft', label: t('accounts.typeAccountWithOverdraft') }
    ],
    placeholder: t('accounts.allTypes')
  },
  {
    key: 'currency',
    type: 'select',
    options: currencyOptions.value,
    placeholder: t('accounts.allCurrencies')
  },
  {
    key: 'archived',
    type: 'select',
    options: [
      { value: '', label: t('accounts.filterAll') },
      { value: 'false', label: t('categories.filterActive') },
      { value: 'true', label: t('accounts.archived') }
    ],
    placeholder: t('accounts.allStatus')
  }
])
</script>
