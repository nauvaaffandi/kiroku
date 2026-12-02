<template>
  <div class="budgets-view">
    <div class="page-header">
      <div>
        <h1>{{ t('budgets.title') }}</h1>
        <p class="page-subtitle">{{ t('budgets.subtitle') }}</p>
      </div>
      <BaseButton @click="openCreate">
        <Plus :size="16" stroke-width="1.75" aria-hidden="true" />
        {{ t('budgets.add') }}
      </BaseButton>
    </div>

    <BudgetSummaryCardsWidget :loading="loading" :summary="summary" />

    <BudgetTableWidget
      :loading="loading"
      :budgets="rows"
      @export="exportCSV"
      @edit="openEdit"
      @delete="confirmDelete"
    />

    <BudgetFormModal :open="modalOpen" :id="editingId" @save="fetchData" @close="modalOpen = false" />

    <BottomSheet
      v-model="deleteConfirm"
      :title="t('budgets.deleteConfirmTitle')"
    >
      <p>{{ t('budgets.deleteConfirmBody', { name: deletingName }) }}</p>
      <template #footer>
        <div class="confirm-actions">
          <BaseButton variant="secondary" @click="cancelDelete">{{ t('common.cancel') }}</BaseButton>
          <BaseButton variant="danger" @click="doDelete">{{ t('common.delete') }}</BaseButton>
        </div>
      </template>
    </BottomSheet>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { budgetRepository, transactionRepository } from '@/repository'
import { useI18n } from '@/locales'
import { useUIStore } from '@/stores/ui'
import BudgetSummaryCardsWidget from '@/views/budgets/components/BudgetSummaryCardsWidget.vue'
import BudgetTableWidget from '@/views/budgets/components/BudgetTableWidget.vue'
import BudgetFormModal from '@/views/budgets/components/BudgetFormModal.vue'
import BottomSheet from '@/components/layout/BottomSheet.vue'
import { BaseButton } from '@/components/ui'
import { Plus } from '@lucide/vue'
import { useLogger } from '@/composables'

const logger = useLogger()

interface BudgetRowLocal {
  id: string
  name: string
  period: string
  amount: number
  currency: string
  spent: number
  remaining: number
  percentageUsed: number
  status: 'over' | 'under'
  isOverBudget: boolean
}

const { t } = useI18n()
const uiStore = useUIStore()

const BUDGET_PERIOD_LABELS: Record<string, string> = {
  weekly: t('budgets.period.weekly'),
  monthly: t('budgets.period.monthly'),
  yearly: t('budgets.period.yearly'),
  oneTime: t('budgets.period.oneTime'),
}
const BUDGET_STATUS_LABELS: Record<string, string> = {
  over: t('budgets.status.over'),
  under: t('budgets.status.under'),
}

const loading = ref(true)
const rows = ref<BudgetRowLocal[]>([])
const summary = ref({ totalBudgets: 0, overBudgets: 0, underBudgets: 0 })

const modalOpen = ref(false)
const editingId = ref<string | null>(null)

const deleteConfirm = ref(false)
const deletingId = ref<string | null>(null)
const deletingName = ref('')

async function fetchData() {
  loading.value = true
  logger.info('[BudgetsView] fetching budgets and transactions')
  try {
    const budgets = await budgetRepository.findAll()
    const transactions = await transactionRepository.findAll()
    const list: BudgetRowLocal[] = budgets.map((b: any) => {
      const spent = transactions.reduce((s, t) => t.category_id === b.id && t.type === 'expense' ? s + t.amount : s, 0)
      const amount = b.amount ?? 0
      const remaining = amount - spent
      const percentageUsed = amount ? (spent / amount) * 100 : 0
      return {
        id: b.id,
        name: b.name,
        period: b.period,
        amount,
        currency: b.currency ?? 'USD',
        spent,
        remaining,
        percentageUsed,
        status: (percentageUsed > 100 ? 'over' : 'under') as 'over' | 'under',
        isOverBudget: percentageUsed > 100
      }
    })
    let over = 0, under = 0
    for (const b of list) { if (b.status === 'over') over++; else under++ }
    rows.value = list
    summary.value = { totalBudgets: list.length, overBudgets: over, underBudgets: under }
  } catch (e) {
    console.error('Failed to fetch budgets:', e)
    uiStore.error(t('budgets.fetchError'))
  } finally {
    loading.value = false
  }
}

function openCreate() { editingId.value = null; modalOpen.value = true }
function openEdit(id: string) { editingId.value = id; modalOpen.value = true }
function confirmDelete(row: BudgetRowLocal) { deletingId.value = row.id; deletingName.value = row.name; deleteConfirm.value = true }
function cancelDelete() { deleteConfirm.value = false; deletingId.value = null; deletingName.value = '' }

async function doDelete() {
  if (!deletingId.value) return
  try {
    logger.warn('[BudgetsView] deleting budget', { id: deletingId.value })
    await budgetRepository.delete(deletingId.value)
    cancelDelete()
    await fetchData()
  } catch (e) {
    console.error('Failed to delete budget:', e)
    uiStore.error((e as Error).message || t('budgets.deleteError'))
  }
}

function exportCSV() {
  logger.info('[BudgetsView] exporting CSV')
  const headers = [t('budgets.table.name'), t('budgets.table.period'), t('budgets.table.budget'), t('budgets.table.spent'), t('budgets.table.remaining'), t('budgets.table.usage'), t('budgets.table.status')]
  const body = rows.value.map(b => [b.name, BUDGET_PERIOD_LABELS[b.period] ?? b.period, b.amount + '', b.spent + '', b.remaining + '', b.percentageUsed + '%', BUDGET_STATUS_LABELS[b.status] ?? b.status])
  const csv = [headers, ...body].map(r => r.map(v => `"${v}"`).join(',')).join('\n')
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
  const link = document.createElement('a')
  link.href = URL.createObjectURL(blob)
  link.download = `budgets-${Date.now()}.csv`
  link.click()
}

onMounted(() => fetchData())
</script>

<style scoped>
@reference "tailwindcss";
.budgets-view { @apply flex flex-col gap-4 p-4 w-full max-w-[480px] mx-auto; }
.page-header { @apply pb-4 flex items-center justify-between gap-4 w-full; border-bottom: 1px solid var(--border-primary); }
.page-header h1 { @apply text-[20px] font-semibold text-[var(--text-primary)]; }
.page-subtitle { @apply text-[0.875rem] mt-1 text-[var(--text-secondary)]; }
.confirm-actions { @apply flex justify-end gap-2 mt-4; }
</style>
