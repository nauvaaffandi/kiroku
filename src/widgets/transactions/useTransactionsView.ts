import { ref, computed, onMounted, watch } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { transactionRepository, accountRepository, categoryRepository } from '@/repository'
import { useRepositoryProxy } from '@/composables/useRepositoryProxy'
import { useUIStore } from '@/stores/ui'
import type { Transaction, TransactionFilters as ITransactionFilters } from '@/types'

const txRepo = useRepositoryProxy(transactionRepository, 'transaction')
const acctRepo = useRepositoryProxy(accountRepository, 'account')
const catRepo = useRepositoryProxy(categoryRepository, 'category')

export function useTransactionsView() {
  const router = useRouter()
  const route = useRoute()
  const uiStore = useUIStore()

  const transactions = ref<Transaction[]>([])
  const loading = ref(false)
  const pagination = ref({ page: 1, limit: 20, total: 0 })
  const filters = ref<ITransactionFilters>({
    account_id: '', category_id: '', type: '', status: '', date_from: '', date_to: '',
    amount_min: '', amount_max: '', q: '', label: '', payee: '', sort: 'date_time', order: 'DESC'
  })
  const summary = ref<Record<string, { income: number; expense: number; net: number }>>({})
  const accountList = ref<any[]>([])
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

  const matchesFilters = (t: Transaction) => {
    const f = filters.value
    if (f.account_id && t.from_account_id !== f.account_id && t.to_account_id !== f.account_id) return false
    if (f.category_id && t.category_id !== f.category_id) return false
    if (f.type && t.type !== f.type) return false
    if (f.status && t.status !== f.status) return false
    if (f.date_from && t.date_time < f.date_from) return false
    if (f.date_to && t.date_time > f.date_to) return false
    if (f.amount_min && t.amount < Number(f.amount_min)) return false
    if (f.amount_max && t.amount > Number(f.amount_max)) return false
    if (f.payee && !(t.payee_payer ?? '').toLowerCase().includes(f.payee.toLowerCase())) return false
    if (f.q) {
      const q = f.q.toLowerCase()
      const text = [t.note, t.payee_payer, t.place_name].join(' ').toLowerCase()
      if (!text.includes(q)) return false
    }
    if (f.label) {
      const labels = Array.isArray(t.labels) ? t.labels : String(t.labels ?? '').split(',')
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
      const filtered = all.filter(matchesFilters)
      filtered.sort((a, b) => {
        const d = filters.value.order === 'DESC' ? -1 : 1
        const key = filters.value.sort as keyof Transaction
        const av = String(a[key] ?? '')
        const bv = String(b[key] ?? '')
        return av < bv ? -d : av > bv ? d : 0
      })
      pagination.value.total = filtered.length
      pagination.value.page = page
      const start = (page - 1) * pagination.value.limit
      transactions.value = filtered.slice(start, start + pagination.value.limit)
      await fetchSummary()
    } finally {
      loading.value = false
    }
  }

  const fetchSummary = async () => {
    try {
      const all = await txRepo.findAll()
      const filtered = all.filter(matchesFilters)
      const result: Record<string, { income: number; expense: number; net: number }> = {}
      for (const t of filtered) {
        const key = t.currency || 'unknown'
        if (!result[key]) result[key] = { income: 0, expense: 0, net: 0 }
        if (t.type === 'income') result[key].income += t.amount
        else if (t.type === 'expense') result[key].expense += t.amount
        result[key].net = result[key].income - result[key].expense
      }
      summary.value = result
    } catch (e) {
      console.error('Failed to compute summary:', e)
    }
  }

  const createTransaction = async (data: Partial<Transaction>) => {
    const id = crypto.randomUUID()
    const now = new Date().toISOString()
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
    await txRepo.update(id, { ...current, ...data, updated_at: new Date().toISOString() } as Transaction)
    await fetchTransactions(pagination.value.page)
  }

  const deleteTransaction = async (id: string) => {
    await txRepo.delete(id)
    await fetchTransactions(pagination.value.page)
  }

  const fetchAccounts = async () => {
    accountList.value = await acctRepo.findAll()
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

  return {
    transactions, accounts: accountList, categories, currentPage, totalPages, loading,
    showFormModal, editingTransaction, showDeleteConfirm, initialDateTime, localFilters,
    searchQuery, handleFilterChange, handleSearch, handleEdit, handleDelete,
    openCreateModal, openScanReceipt, closeDeleteConfirm, executeDelete,
    handleFormSubmit, prevPage, nextPage
  }
}
