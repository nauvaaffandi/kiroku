<template>
  <div class="scheduled-page">
    <div class="header-actions">
      <BaseButton
        variant="secondary"
        size="sm"
        @click="showFilters = true"
      >
        <FilterIcon :size="18" stroke-width="1.75" aria-hidden="true" />
        {{ t('common.filters') }}
      </BaseButton>
      <RouterLink to="/scheduled/new" class="add-link">
        <BaseButton>
          <Plus :size="20" stroke-width="1.75" aria-hidden="true" />
          {{ t('scheduled.addScheduled') }}
        </BaseButton>
      </RouterLink>
    </div>

    <ScheduledFilterDrawer
      v-model="showFilters"
      :filters="filters"
      :search-query="searchQuery"
      @apply="handleApply"
    />

    <ScheduledList
      :scheduled="scheduled"
      @edit="handleEdit"
      @toggle="handleToggle"
      @delete="handleDelete"
      @create="goNew"
    />
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, watch } from 'vue'
import { RouterLink, useRouter } from 'vue-router'
import { scheduledRepository } from '@/repository'
import { useRepositoryProxy } from '@/composables/useRepositoryProxy'
import { useI18n } from '@/locales'
import type { ScheduledPayment, ScheduledFilters as ScheduledFiltersType } from '@/types'
import { ScheduledList, ScheduledFilterDrawer } from '@/views/scheduled/components'
import { BaseButton } from '@/components/ui'
import { Plus, FilterIcon } from '@lucide/vue'
import { useLogger } from '@/composables/useLogger'
import { isDev } from '@/utils/env'

const logger = useLogger()

const schedRepo = useRepositoryProxy(scheduledRepository, 'scheduled')
const { t } = useI18n()
const router = useRouter()

const scheduled = ref<ScheduledPayment[]>([])
const loading = ref(false)
const pagination = ref({ page: 1, pageSize: 20, total: 0 })
const filters = ref<ScheduledFiltersType>({
  q: '', type: '', frequency: '', active: '', sort: 'next_run', order: 'ASC'
})

const searchQuery = ref('')
const showFilters = ref(false)

const fetchScheduled = async (page = 1) => {
  logger.info('[ScheduledView] fetching scheduled', { page })
  loading.value = true
  try {
    const rows = await schedRepo.findAll()
    let list = [...rows] as ScheduledPayment[]
    if (filters.value.q) {
      const q = filters.value.q.toLowerCase()
      list = list.filter((s) => s.name.toLowerCase().includes(q))
    }
    if (filters.value.type) list = list.filter((s) => s.type === filters.value.type)
    if (filters.value.frequency) list = list.filter((s) => s.frequency === filters.value.frequency)
    if (filters.value.active === 'true') list = list.filter((s) => s.active)
    if (filters.value.active === 'false') list = list.filter((s) => !s.active)
    list.sort((a, b) => {
      const d = filters.value.order === 'DESC' ? -1 : 1
      const key = filters.value.sort as keyof ScheduledPayment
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

const deleteScheduled = async (id: string) => {
  await schedRepo.delete(id)
  await fetchScheduled(pagination.value.page)
}

const toggleScheduled = async (id: string) => {
  const current = await schedRepo.findById(id)
  if (current) {
    await schedRepo.update(id, { ...current, active: !current.active, updated_at: new Date().toISOString() } as ScheduledPayment)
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

const handleApply = (nextFilters: ScheduledFiltersType, nextSearch: string) => {
  filters.value = { ...nextFilters }
  searchQuery.value = nextSearch
  fetchScheduled(1)
}

const handleEdit = (s: ScheduledPayment) => {
  router.push(`/scheduled/${s.id}/edit`)
}

const handleToggle = (s: ScheduledPayment) => {
  toggleScheduled(s.id)
}

const handleDelete = (id: string) => {
  if (confirm(t('scheduled.deleteConfirm'))) {
    if (isDev()) logger.warn('[ScheduledView] deleting scheduled payment', { id })
    deleteScheduled(id)
  }
}

const goNew = () => {
  router.push('/scheduled/new')
}

onMounted(async () => {
  await fetchScheduled(1)
})
</script>

<style scoped>
@reference "tailwindcss";

.scheduled-page {
  @apply m-auto flex max-w-md flex-col gap-4 px-4 py-4 bg-[var(--bg-card)];
}

.header-actions {
  @apply flex gap-4 items-end shrink-0 mb-4;
}

.add-link {
  @apply shrink-0;
}
</style>
