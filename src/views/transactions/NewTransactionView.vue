<template>
  <div class="transaction-new-page">
    <PageHeader :title="t('transactions.createTransaction')" @back="goBack" />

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
      @add-label="handleAddLabel"
    />
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useUIStore } from '@/stores/ui'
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
import { mergeAutoAssignLabels, composeDateTime } from '@/utils'
import { useDefaultAccount } from '@/composables/useDefaultAccount'
import type { Account, Category, Label } from '@/types'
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
const uiStore = useUIStore()
const route = useRoute()
const router = useRouter()

const defaultAccount = useDefaultAccount()

const accounts = ref<Account[]>([])
const categories = ref<Category[]>([])
const currencies = ref<string[]>([])
const labels = ref<Label[]>([])
const isSubmitting = ref(false)

const now = new Date().toISOString()
const form = ref<TransactionFormData>({
  type: 'expense',
  date: now.slice(0, 10),
  time: now.slice(11, 16),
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

const goBack = async () => {
  await uiStore.goBackOrStay()
}

const handleAddLabel = () => {
  uiStore.setPendingReturn(route.fullPath)
  router.push('/labels')
}

const loadReferenceData = async () => {
  accounts.value = (await acctRepo.findAll()).filter((a) => !a.archived)
  categories.value = await catRepo.findAll()
  const picked = await currencyRepo.findPicked()
  currencies.value = picked.map((c) => c.code)
  labels.value = await lblRepo.findAll()
}

const applyQueryParams = () => {
  const q = route.query
  const queryForm: Partial<TransactionFormData> = {}

  if (q.type) queryForm.type = q.type as TransactionFormData['type']
  if (q.date) queryForm.date = q.date as string
  if (q.time) queryForm.time = q.time as string
  if (q.amount) queryForm.amount = q.amount as string
  if (q.currency) queryForm.currency = q.currency as string
  if (q.from_account_id) queryForm.from_account_id = q.from_account_id as string
  if (q.to_account_id) queryForm.to_account_id = q.to_account_id as string
  if (q.category_id) queryForm.category_id = q.category_id as string
  if (q.payment_type) queryForm.payment_type = q.payment_type as string
  if (q.payee_payer) queryForm.payee_payer = q.payee_payer as string
  if (q.labels) queryForm.labels = q.labels as string
  if (q.note) queryForm.note = q.note as string
  if (q.place_name) queryForm.place_name = q.place_name as string
  if (q.warranty_until) queryForm.warranty_until = q.warranty_until as string
  if (q.status) queryForm.status = q.status as TransactionFormData['status']

  if (Object.keys(queryForm).length > 0) {
    form.value = { ...form.value, ...queryForm }
  }
}

const handleSubmit = async (formData: TransactionFormData) => {
  isSubmitting.value = true
  try {
    logger.info('[NewTransactionView] creating transaction', { data: formData })
    await txRepo.create({
      type: formData.type,
      date_time: composeDateTime(formData.date, formData.time),
      amount: Number(formData.amount),
      currency: formData.currency,
      from_account_id: formData.from_account_id || null,
      to_account_id: formData.to_account_id || null,
      category_id: formData.category_id || null,
      payment_type: formData.payment_type,
      payee_payer: formData.payee_payer,
      labels: formData.labels,
      note: formData.note,
      place_name: formData.place_name,
      warranty_until: formData.warranty_until || null,
      status: formData.status,
      place_lat: null,
      place_lng: null,
      attachments: '',
      template_id: null,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    })
    logger.info('[NewTransactionView] transaction created')
    await Preferences.set({ key: KV_LAST_TXN_DATE, value: new Date().toISOString().slice(0, 10) })
    goBack()
  } catch (err) {
    logger.error('[NewTransactionView] create failed', err)
  } finally {
    isSubmitting.value = false
  }
}

onMounted(async () => {
  await loadReferenceData()
  applyQueryParams()
  const def = await defaultAccount.load()
  const accountIds = new Set(accounts.value.map((a) => a.id))
  const type = form.value.type
  const pick = (id: string) => id && accountIds.has(id) ? id : ''
  if (type === 'transfer') {
    if (!form.value.from_account_id) form.value.from_account_id = pick(def.transferFrom)
    if (!form.value.to_account_id) form.value.to_account_id = pick(def.transferTo)
  } else {
    if (!form.value.from_account_id) {
      form.value.from_account_id = pick(type === 'expense' ? def.expense : def.income)
    }
  }
  form.value = { ...form.value, labels: mergeAutoAssignLabels(form.value.labels, labels.value) }
})
</script>

<style scoped>
@reference "tailwindcss";

.transaction-new-page {
  @apply min-h-screen flex flex-col gap-4 bg-[var(--bg-primary)] dark:bg-[var(--bg-primary)];
}
</style>
