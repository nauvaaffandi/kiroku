<template>
  <div class="scheduled-page">
    <header class="page-header">
      <div>
        <h1>{{ t('scheduled.title') }}</h1>
        <p class="page-subtitle">{{ t('scheduled.subtitle') }}</p>
      </div>
      <BaseButton @click="openCreateModal">
        <Plus :size="20" stroke-width="1.75" aria-hidden="true" />
        {{ t('scheduled.addScheduled') }}
      </BaseButton>
    </header>

    <ScheduledFilters
      v-model="localFilters"
      :searchQuery="searchQuery"
      @change="handleFilterChange"
      @search="handleSearch"
    />

    <ScheduledList
      :scheduled="scheduled"
      @edit="handleEdit"
      @toggle="handleToggle"
      @delete="handleDelete"
      @create="openCreateModal"
    />

    <ScheduledFormModal
      v-model="showFormModal"
      :scheduled="editingScheduled"
      :accounts="accountList"
      :categories="categoryList"
      @submit="handleFormSubmit"
    />
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, watch } from 'vue'
import { scheduledRepository, accountRepository, categoryRepository } from '@/repository'
import { useRepositoryProxy } from '@/composables/useRepositoryProxy'
import { useI18n } from '@/locales'
import type { ScheduledTransaction, ScheduledFilters as ScheduledFiltersType } from '@/types'
import { ScheduledList, ScheduledFormModal, ScheduledFilters } from '@/views/scheduled/components'
import { BaseButton } from '@/components/ui'
import { Plus } from '@lucide/vue'
import { useLogger } from '@/composables'
import { isDev } from '@/utils/env'

const logger = useLogger()

const schedRepo = useRepositoryProxy(scheduledRepository, 'scheduled')
const acctRepo = useRepositoryProxy(accountRepository, 'account')
const catRepo = useRepositoryProxy(categoryRepository, 'category')
const { t } = useI18n()

const scheduled = ref<any[]>([])
const loading = ref(false)
const pagination = ref({ page: 1, pageSize: 20, total: 0 })
const filters = ref<ScheduledFiltersType>({
  q: '', type: '', frequency: '', active: '', sort: 'next_run', order: 'ASC'
})

const showFormModal = ref(false)
const editingScheduled = ref<ScheduledTransaction | null>(null)

const accountList = ref<any[]>([])
const categoryList = ref<any[]>([])

const localFilters = ref<ScheduledFiltersType>({
  q: '',
  type: '',
  frequency: '',
  active: '',
  sort: 'next_run',
  order: 'ASC'
})

const searchQuery = ref('')

const fetchScheduled = async (page = 1) => {
  logger.info('[ScheduledView] fetching scheduled', { page })
  loading.value = true
  try {
    const rows = await schedRepo.findAll()
    let list = [...rows]
    if (filters.value.q) {
      const q = filters.value.q.toLowerCase()
      list = list.filter((s) => s.name.toLowerCase().includes(q))
    }
    if (filters.value.type) list = list.filter((s) => s.type === filters.value.type)
    if (filters.value.frequency) list = list.filter((s) => s.frequency === filters.value.frequency)
    if (filters.value.active === 'true') list = list.filter((s) => s.active)
    list.sort((a, b) => {
      const d = filters.value.order === 'DESC' ? -1 : 1
      const key = filters.value.sort as keyof ScheduledTransaction
      const av = String(a[key] ?? '')
      const bv = String(b[key] ?? '')
      return av < bv ? -d : av > bv ? d : 0
    })
    scheduled.value = list
    pagination.value = { ...pagination.value, page, total: list.length }
  } finally {
    loading.value = false
  }
}

const createScheduled = async (data: Partial<ScheduledTransaction>) => {
  const id = crypto.randomUUID()
  const now = new Date().toISOString()
  const row: ScheduledTransaction = {
    id, name: '', type: 'expense', frequency: 'monthly', start_date: now, end_date: null,
    cron_expression: null, amount: 0, currency: '', from_account_id: null, to_account_id: null,
    category_id: null, description: '', active: true, next_run: null, occurrences_done: 0,
    created_at: now, updated_at: now, ...data
  } as ScheduledTransaction
  await schedRepo.create(row)
  await fetchScheduled(pagination.value.page)
  return id
}

const updateScheduled = async (id: string, data: Partial<ScheduledTransaction>) => {
  const current = await schedRepo.findById(id)
  if (!current) throw new Error('Scheduled transaction not found')
  await schedRepo.update(id, { ...current, ...data, updated_at: new Date().toISOString() } as ScheduledTransaction)
  await fetchScheduled(pagination.value.page)
}

const deleteScheduled = async (id: string) => {
  await schedRepo.delete(id)
  await fetchScheduled(pagination.value.page)
}

const toggleScheduled = async (id: string) => {
  const current = await schedRepo.findById(id)
  if (current) {
    await schedRepo.update(id, { ...current, active: !current.active, updated_at: new Date().toISOString() } as ScheduledTransaction)
  }
  await fetchScheduled(pagination.value.page)
}

let searchTimeout: ReturnType<typeof setTimeout>
watch(searchQuery, (value) => {
  clearTimeout(searchTimeout)
  searchTimeout = setTimeout(() => {
    filters.value.q = value
    fetchScheduled(1)
  }, 300)
})

const handleFilterChange = () => {
  filters.value = { ...localFilters.value }
  fetchScheduled(1)
}

const handleSearch = (value: string) => {
  searchQuery.value = value
}

const handleEdit = (s: ScheduledTransaction) => {
  editingScheduled.value = s
  showFormModal.value = true
}

const handleToggle = (s: ScheduledTransaction) => {
  toggleScheduled(s.id)
}

const handleDelete = (id: string) => {
  if (confirm(t('scheduled.deleteConfirm'))) {
    if (isDev()) logger.warn('[ScheduledView] deleting scheduled', { id })
    deleteScheduled(id)
  }
}

const openCreateModal = () => {
  editingScheduled.value = null
  showFormModal.value = true
}

const handleFormSubmit = async (data: Partial<ScheduledTransaction>) => {
  if (isDev()) logger.info('[ScheduledView] saving scheduled', { id: editingScheduled.value?.id, data })
  if (editingScheduled.value) {
    await updateScheduled(editingScheduled.value.id, data)
  } else {
    await createScheduled(data)
  }
  showFormModal.value = false
  editingScheduled.value = null
  await fetchScheduled(1)
}

onMounted(async () => {
  await Promise.all([fetchScheduled(1), acctRepo.findAll().then(rows => { accountList.value = rows }), catRepo.findAll().then(rows => { categoryList.value = rows })])
})
</script>

<style scoped>
@reference "tailwindcss";
.page-header {
  @apply flex justify-between items-start mb-6 gap-4;
}

.page-header svg,
.page-header [class*="lucide-icon"],
.page-header i {
  @apply mr-2;
}

.page-header h1 {
  @apply text-[20px] font-semibold m-0 text-[var(--text-primary)];
}

.page-subtitle {
  @apply text-sm mt-1 mb-0 text-[var(--text-muted)];
}

.header-actions {
  @apply flex gap-3 shrink-0;
}
</style>
