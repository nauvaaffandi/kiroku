<template>
  <div class="transaction-edit-page">
    <PageHeader :title="t('transactions.editTransaction')" @back="goBack" />

    <TransactionForm
      v-model="form"
      :typeOptions="typeOptions"
      :currencyOptions="currencyOptions"
      :accountOptions="accountOptions"
      :toAccountOptions="toAccountOptions"
      :categoryOptions="categoryOptions"
      :statusOptions="statusOptions"
      :labelOptions="labels"
      :isSubmitting="isSubmitting"
      @submit="handleSubmit"
      @cancel="goBack"
    />
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import {
  transactionRepository,
  accountRepository,
  categoryRepository,
  currencyRepository,
  labelRepository
} from '@/repository'
import { useRepositoryProxy } from '@/composables/useRepositoryProxy'
import { useI18n } from '@/locales'
import { useSettingsStore } from '@/stores/settings'
import { mergeAutoAssignLabels, composeDateTime, splitDateTime } from '@/utils'
import type {
  Transaction,
  Account,
  Category,
  Label
} from '@/types'
import { PageHeader } from '@/components/ui'
import { useLogger } from '@/composables'
import TransactionForm from './components/TransactionForm.vue'
import type { TransactionFormData } from './components/TransactionForm.vue'
import { Preferences } from '@capacitor/preferences'

const logger = useLogger()

const KV_LAST_TXN_DATE = 'wallet_reminder:last_txn_date'

const txRepo = useRepositoryProxy(transactionRepository, 'transaction')
const acctRepo = useRepositoryProxy(accountRepository, 'account')
const catRepo = useRepositoryProxy(categoryRepository, 'category')
const currencyRepo = useRepositoryProxy(currencyRepository, 'currency')
const lblRepo = useRepositoryProxy(labelRepository, 'label')
const { t } = useI18n()
const settingsStore = useSettingsStore()
const router = useRouter()
const route = useRoute()

const transaction = ref<Transaction | null>(null)
const accounts = ref<Account[]>([])
const categories = ref<Category[]>([])
const currencies = ref<string[]>([])
const labels = ref<Label[]>([])
const isSubmitting = ref(false)

const form = ref<TransactionFormData>({
  type: 'expense',
  date: '',
  time: '',
  amount: '0',
  currency: settingsStore.baseCurrency,
  from_account_id: '',
  to_account_id: '',
  category_id: '',
  payment_type: '',
  payee_payer: '',
  labels: '',
  note: '',
  place_name: '',
  warranty_until: '',
  status: 'cleared'
})

const typeOptions = [
  { value: 'income', label: t('transactions.typeIncome') },
  { value: 'expense', label: t('transactions.typeExpense') },
  { value: 'transfer', label: t('transactions.typeTransfer') }
]

const statusOptions = [
  { value: 'cleared', label: t('transactions.statusCleared') },
  { value: 'pending', label: t('transactions.statusPending') }
]

const currencyOptions = computed(() =>
  currencies.value.map((c) => ({ value: c, label: c }))
)

const accountOptions = computed(() =>
  accounts.value.map((a) => ({ value: a.id, label: a.name }))
)

const toAccountOptions = computed(() => {
  const fromId = form.value.from_account_id
  return accounts.value
    .filter((a) => a.id !== fromId)
    .map((a) => ({ value: a.id, label: a.name }))
})

const categoryOptions = computed(() =>
  categories.value
    .filter((c) => !c.children || c.children.length === 0)
    .map((c) => ({ value: c.id, label: c.path || c.name }))
)

const goBack = () => {
  router.back()
}

const loadTransaction = async () => {
  const id = route.params.id as string
  if (!id) {
    logger.warn('[TransactionEditView] missing transaction id')
    goBack()
    return
  }
  logger.info('[TransactionEditView] loading transaction', { id })
  const tx = await txRepo.findById(id)
  if (!tx) {
    logger.warn('[TransactionEditView] transaction not found', { id })
    goBack()
    return
  }
  transaction.value = tx
  const { date, time } = splitDateTime(tx.date_time)
  form.value = {
    type: tx.type,
    date: date,
    time: time,
    amount: String(tx.amount),
    currency: tx.currency,
    from_account_id: tx.from_account_id ?? '',
    to_account_id: tx.to_account_id ?? '',
    category_id: tx.category_id ?? '',
    payment_type: tx.payment_type,
    payee_payer: tx.payee_payer,
    labels: Array.isArray(tx.labels) ? tx.labels.join(', ') : (tx.labels ?? ''),
    note: tx.note,
    place_name: tx.place_name,
    warranty_until: tx.warranty_until ?? '',
    status: tx.status
  }
  form.value = { ...form.value, labels: mergeAutoAssignLabels(form.value.labels, labels.value) }
}

const loadReferenceData = async () => {
  accounts.value = (await acctRepo.findAll()).filter((a) => !a.archived)
  categories.value = await catRepo.findAll()
  currencies.value = (await currencyRepo.findPicked()).map((c) => c.code)
  labels.value = await lblRepo.findAll()
}

const handleSubmit = async (formData: TransactionFormData) => {
  if (!transaction.value) return
  isSubmitting.value = true
  try {
    logger.info('[TransactionEditView] updating transaction', {
      id: transaction.value.id,
      data: formData
    })
    const { date, time, ...payload } = formData
    await txRepo.update(transaction.value.id, {
      ...payload,
      date_time: composeDateTime(date, time),
      amount: Number(formData.amount),
      from_account_id: formData.from_account_id || null,
      to_account_id: formData.to_account_id || null,
      category_id: formData.category_id || null,
      warranty_until: formData.warranty_until || null,
      updated_at: new Date().toISOString()
    } as Transaction)
    logger.info('[TransactionEditView] transaction updated')
    await Preferences.set({ key: KV_LAST_TXN_DATE, value: new Date().toISOString().slice(0, 10) })
    goBack()
  } catch (err) {
    logger.error('[TransactionEditView] update failed', err)
  } finally {
    isSubmitting.value = false
  }
}

onMounted(async () => {
  await loadReferenceData()
  await loadTransaction()
})
</script>

<style scoped>
@reference "tailwindcss";

.transaction-edit-page {
  @apply min-h-screen flex flex-col gap-4 bg-[var(--bg-primary)] dark:bg-[var(--bg-primary)];
}
</style>
