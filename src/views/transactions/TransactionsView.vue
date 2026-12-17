<template>
  <div class="transactions-page">
    <TransactionsHeader
      :loading="loading"
      @scan-receipt="openScanReceipt"
      @create="goCreate"
    />

    <FilterWidget :label="t('transactions.filters')" />

    <div class="table-wrap">
      <TransactionTable
        :transactions="transactions"
        :loading="loading"
        @edit="handleEdit"
        @delete="handleDelete"
      />
    </div>

    <TransactionsPagination
      :currentPage="currentPage"
      :totalPages="totalPages"
      @prev="prevPage"
      @next="nextPage"
    />

    <TransactionFormModal
      v-model="showFormModal"
      :transaction="editingTransaction"
      :accounts="accounts"
      :categories="categories"
      :initial-date-time="initialDateTime"
      @submit="handleFormSubmit"
    />
    <BaseModal v-model="showDeleteConfirm" title="{{ t('transactions.deleteTransaction') }}" size="sm">
      <p>{{ t('transactions.deleteConfirm') }}</p>
      <template #actions>
        <BaseButton variant="secondary" @click="closeDeleteConfirm">{{ t('common.cancel') }}</BaseButton>
        <BaseButton variant="danger" @click="executeDelete" :disabled="loading">
          {{ t('common.delete') }}
        </BaseButton>
      </template>
    </BaseModal>
  </div>
</template>

<script setup lang="ts">
import { useI18n } from '@/locales'
import { ref, computed, onMounted, watch } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { transactionRepository, accountRepository, categoryRepository } from '@/repository'
import { useRepositoryProxy } from '@/composables/useRepositoryProxy'
import { useUIStore } from '@/stores/ui'
import { useFilterStore } from '@/stores/filter'
import { useFilter } from '@/composables'
import { sortArray } from '@/utils/arraySort'
import { paginateArray } from '@/utils/pagination'
import { generateId, nowISO } from '@/utils/id'
import type { Transaction } from '@/types'
import { FilterWidget } from '@/widgets/filter'
import { TransactionTable, TransactionFormModal, TransactionsHeader, TransactionsPagination } from '@/views/transactions/components'
import { BaseButton, BaseModal } from '@/components/ui'
import { Preferences } from '@capacitor/preferences'

const { t } = useI18n()

const router = useRouter()
const route = useRoute()
const uiStore = useUIStore()
const filterStore = useFilterStore()

const KV_LAST_TXN_DATE = 'wallet_reminder:last_txn_date'

const txRepo = useRepositoryProxy(transactionRepository, 'transaction')
const acctRepo = useRepositoryProxy(accountRepository, 'account')
const catRepo = useRepositoryProxy(categoryRepository, 'category')

const transactions = ref<Transaction[]>([])
const loading = ref(false)
const pagination = ref({ page: 1, limit: 20, total: 0 })
const summary = ref<Record<string, { income: number; expense: number; net: number }>>({})
const accounts = ref<any[]>([])
const categories = ref<any[]>([])

const showFormModal = ref(false)
const editingTransaction = ref<Transaction | null>(null)
const showDeleteConfirm = ref(false)
const deleteId = ref<string | null>(null)

const initialDateTime = computed(() => {
  const d = route.query.date as string | undefined
  return d ? `${d}T00:00` : undefined
})

const dateRange = computed(() => filterStore.dateRange)
const isAllAccounts = computed(() => filterStore.isAllAccounts)
const selectedAccounts = computed(() => filterStore.filter.selectedAccounts)

const totalPages = computed(() => Math.ceil(pagination.value.total / pagination.value.limit))
const currentPage = computed(() => pagination.value.page)

const { setFilterRange, setFilterAccount, filterTransactions } = useFilter()

const applyStoreFilters = (all: Transaction[]) => {
	const range = dateRange.value
	setFilterRange(range.from || range.to ? { from: range.from ?? '', to: range.to ?? '\uffff' } : null)
	const accountId = !isAllAccounts.value && selectedAccounts.value.length > 0 ? selectedAccounts.value[0] : null
	setFilterAccount(accountId)
	return filterTransactions(all)
}

const fetchTransactions = async (page = 1) => {
  loading.value = true
  try {
    const all = await txRepo.findAll()
    const filtered = applyStoreFilters(all)
    const sorted = sortArray(filtered, 'date_time', 'DESC')
    const { items, meta } = paginateArray(sorted, page, pagination.value.limit)
    pagination.value.total = meta.total
    pagination.value.page = meta.page
    transactions.value = items
    await fetchSummary()
  } finally {
    loading.value = false
  }
}

const fetchSummary = async () => {
  try {
    const all = await txRepo.findAll()
    const filtered = applyStoreFilters(all)
    const result: Record<string, { income: number; expense: number; net: number }> = {}
    for (const txn of filtered) {
      const key = txn.currency || 'unknown'
      if (!result[key]) result[key] = { income: 0, expense: 0, net: 0 }
      if (txn.type === 'income') result[key].income += txn.amount
      else if (txn.type === 'expense') result[key].expense += txn.amount
      result[key].net = result[key].income - result[key].expense
    }
    summary.value = result
  } catch (e) {
    console.error('Failed to compute summary:', e)
  }
}

const createTransaction = async (data: Partial<Transaction>) => {
  const id = generateId()
  const now = nowISO()
  const transaction: Transaction = {
    id, type: 'expense', date_time: now, amount: 0, currency: '',
    from_account_id: null, to_account_id: null, category_id: null, labels: '',
    note: '', payee_payer: '', payment_type: '', warranty_until: null, status: 'cleared',
    place_name: '', place_lat: null, place_lng: null, attachments: '', template_id: null,
    created_at: now, updated_at: now, ...data
  } as Transaction
  await txRepo.create(transaction)
  await Preferences.set({ key: KV_LAST_TXN_DATE, value: new Date().toISOString().slice(0, 10) })
  await fetchTransactions(pagination.value.page)
  return id
}

const updateTransaction = async (id: string, data: Partial<Transaction>) => {
  const current = await txRepo.findById(id)
  if (!current) throw new Error('Transaction not found')
  await txRepo.update(id, { ...current, ...data, updated_at: nowISO() } as Transaction)
  await fetchTransactions(pagination.value.page)
}

const deleteTransaction = async (id: string) => {
  await txRepo.delete(id)
  await fetchTransactions(pagination.value.page)
}

const fetchAccounts = async () => {
  accounts.value = await acctRepo.findAll()
}

const fetchCategories = async () => {
  categories.value = await catRepo.findAll()
}

watch(
  () => filterStore.filter,
  () => fetchTransactions(1),
  { deep: true }
)

const handleEdit = (txn: Transaction) => {
  editingTransaction.value = txn
  showFormModal.value = true
}
const handleDelete = (id: string) => {
  deleteId.value = id
  showDeleteConfirm.value = true
}
const goCreate = () => {
  uiStore.setPendingReturn()
  router.push('/transactions/new')
}
const openScanReceipt = () => { router.push('/transactions/scan') }
const closeDeleteConfirm = () => {
  showDeleteConfirm.value = false
  deleteId.value = null
}
const executeDelete = async () => {
  if (deleteId.value) {
    try {
      await deleteTransaction(deleteId.value)
      uiStore.success(t('settings.transactionDeleted'))
    } catch (e) {
      // Error handled via proxy toast
    }
    closeDeleteConfirm()
  }
}
const handleFormSubmit = async (data: Partial<Transaction>) => {
  try {
    if (editingTransaction.value) {
      await updateTransaction(editingTransaction.value.id, data)
      uiStore.success(t('settings.transactionUpdated'))
    } else {
      await createTransaction(data)
      uiStore.success(t('settings.transactionCreated'))
    }
    showFormModal.value = false
    editingTransaction.value = null
  } catch (e) {
    // Error handled via proxy toast
  }
}
const prevPage = () => {
  if (currentPage.value > 1) fetchTransactions(currentPage.value - 1)
}
const nextPage = () => {
  if (currentPage.value < totalPages.value) fetchTransactions(currentPage.value + 1)
}

onMounted(async () => {
  await Promise.all([
    fetchTransactions(),
    fetchAccounts(),
    fetchCategories(),
    filterStore.fetchAccounts()
  ])
  if (route.query.create === 'true' || route.query.type) {
    goCreate()
    router.replace({ query: { ...route.query, create: undefined, date: undefined } })
  }
})
</script>

<style scoped>
@reference "tailwindcss";

.transactions-page {
  @apply min-h-screen flex flex-col;
}

.filter-toolbar {
  @apply flex flex-col gap-3 md:flex-row md:items-center md:justify-between px-4 py-3;
}

.search-field {
  @apply flex-1 min-w-[0];
}

.table-wrap {
  @apply w-full overflow-x-auto m-4;
}

@media (max-width: 768px) {
  .table-wrap {
    @apply my-3 mx-0;
  }
}
</style>
