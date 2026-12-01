<template>
  <div class="transactions-page">
    <TransactionsHeader
      :loading="loading"
      @export-csv="handleExportCsv"
      @export-excel="handleExportExcel"
      @scan-receipt="openScanReceipt"
      @create="openCreateModal"
    />
    <TransactionFilters
      v-model="localFilters"
      :categories="categories"
      :accounts="accounts"
      :searchQuery="searchQuery"
      @change="handleFilterChange"
      @search="handleSearch"
    />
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
import { sortArray } from '@/utils/arraySort'
import { filterByPredicate } from '@/utils/arrayFilter'
import { paginateArray } from '@/utils/pagination'
import { generateId, nowISO } from '@/utils/id'
import type { Transaction, TransactionFilters as ITransactionFilters } from '@/types'
import { TransactionTable, TransactionFormModal, TransactionFilters, TransactionsHeader, TransactionsPagination } from '@/views/transactions/components'
import { BaseButton, BaseModal } from '@/components/ui'
import { useTransactionExport } from '@/composables/useTransactionExport'

const { t } = useI18n()

const router = useRouter()
const route = useRoute()
const uiStore = useUIStore()

const txRepo = useRepositoryProxy(transactionRepository, 'transaction')
const acctRepo = useRepositoryProxy(accountRepository, 'account')
const catRepo = useRepositoryProxy(categoryRepository, 'category')

const transactions = ref<Transaction[]>([])
const loading = ref(false)
const pagination = ref({ page: 1, limit: 20, total: 0 })
const filters = ref<ITransactionFilters>({
  account_id: '', category_id: '', type: '', status: '', date_from: '', date_to: '',
  amount_min: '', amount_max: '', q: '', label: '', payee: '', sort: 'date_time', order: 'DESC'
})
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
const localFilters = ref<ITransactionFilters>({
  account_id: '', category_id: '', type: '', status: '', date_from: '', date_to: '',
  amount_min: '', amount_max: '', q: '', label: '', payee: '', sort: 'date_time', order: 'DESC'
})
const searchQuery = ref('')

const matchesFilters = (txn: Transaction) => {
  const f = filters.value
  if (f.account_id && txn.from_account_id !== f.account_id && txn.to_account_id !== f.account_id) return false
  if (f.category_id && txn.category_id !== f.category_id) return false
  if (f.type && txn.type !== f.type) return false
  if (f.status && txn.status !== f.status) return false
  if (f.date_from && txn.date_time < f.date_from) return false
  if (f.date_to && txn.date_time > f.date_to) return false
  if (f.amount_min && txn.amount < Number(f.amount_min)) return false
  if (f.amount_max && txn.amount > Number(f.amount_max)) return false
  if (f.payee && !(txn.payee_payer ?? '').toLowerCase().includes(f.payee.toLowerCase())) return false
  if (f.q) {
    const q = f.q.toLowerCase()
    const text = [txn.note, txn.payee_payer, txn.place_name].join(' ').toLowerCase()
    if (!text.includes(q)) return false
  }
  if (f.label) {
    const labels = Array.isArray(txn.labels) ? txn.labels : String(txn.labels ?? '').split(',')
    if (!labels.map((l) => l.trim()).includes(f.label)) return false
  }
  return true
}

const totalPages = computed(() => Math.ceil(pagination.value.total / pagination.value.limit))
const currentPage = computed(() => pagination.value.page)

const fetchTransactions = async (page = 1) => {
  loading.value = true
  try {
    const all = await txRepo.findAll()
    const filtered = filterByPredicate(all, matchesFilters)
    const sorted = sortArray(filtered, filters.value.sort as keyof Transaction, filters.value.order as 'ASC' | 'DESC')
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
    const filtered = filterByPredicate(all, matchesFilters)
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

let searchTimeout: ReturnType<typeof setTimeout>
watch(searchQuery, (value) => {
  clearTimeout(searchTimeout)
  searchTimeout = setTimeout(() => {
    filters.value.q = value
    fetchTransactions(1)
  }, 300)
})

const handleFilterChange = () => {
  filters.value = { ...localFilters.value }
  fetchTransactions(1)
}
const handleSearch = (value: string) => { searchQuery.value = value }
const handleEdit = (txn: Transaction) => {
  editingTransaction.value = txn
  showFormModal.value = true
}
const handleDelete = (id: string) => {
  deleteId.value = id
  showDeleteConfirm.value = true
}
const openCreateModal = () => {
  editingTransaction.value = null
  showFormModal.value = true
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
      uiStore.success('Transaction deleted')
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
      uiStore.success('Transaction updated')
    } else {
      await createTransaction(data)
      uiStore.success('Transaction created')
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
    fetchCategories()
  ])
  if (route.query.create === 'true' || route.query.type) {
    openCreateModal()
    router.replace({ query: { ...route.query, create: undefined, date: undefined } })
  }
})

const handleExportCsv = async () => {
  const { exportCsv } = useTransactionExport()
  await exportCsv()
}

const handleExportExcel = async () => {
  const { exportExcel } = useTransactionExport()
  await exportExcel()
}
</script>

<style scoped>
@reference "tailwindcss";

.transactions-page {
  @apply min-h-screen flex flex-col;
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
