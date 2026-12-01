<template>
  <div class="widget-card">
    <SectionHeader :title="t('budgets.table.title')">
      <template #action>
        <button @click="$emit('export')" class="btn-secondary">CSV</button>
      </template>
    </SectionHeader>
    <div class="widget-content" v-if="!loading">
      <div class="budget-table-container">
        <table class="budget-table">
          <thead>
            <tr>
              <th>{{ t('budgets.table.name') }}</th>
              <th>{{ t('budgets.table.period') }}</th>
              <th class="text-right">{{ t('budgets.table.budget') }}</th>
              <th class="text-right">{{ t('budgets.table.spent') }}</th>
              <th class="text-right">{{ t('budgets.table.remaining') }}</th>
              <th class="text-right">{{ t('budgets.table.usage') }}</th>
              <th>{{ t('budgets.table.status') }}</th>
              <th>{{ t('budgets.table.actions') }}</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="budget in budgets" :key="budget.id">
              <td>{{ budget.name }}</td>
              <td><span class="period-badge" :class="budget.period">{{ BUDGET_PERIOD_LABELS[budget.period] ?? budget.period }}</span></td>
              <td class="text-right">{{ formatCurrency(budget.amount) }}</td>
               <td class="text-right">{{ formatCurrency(budget.spent) }}</td>
               <td class="text-right" :class="budget.remaining < 0 ? 'negative' : ''">{{ formatCurrency(budget.remaining) }}</td>
              <td class="text-right">{{ budget.percentageUsed }}%</td>
              <td><span class="status-badge" :class="budget.status">{{ statusLabel(budget.status) }}</span></td>
              <td class="text-right">
                <button @click="$emit('edit', budget.id)" class="icon-btn edit" aria-label="Edit">{{ t('common.edit') }}</button>
                <button @click="$emit('delete', budget)" class="icon-btn delete" aria-label="Delete">{{ t('common.delete') }}</button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
    <div v-else class="widget-content">
      <div class="skeleton skeleton-table-row" v-for="i in 5" :key="i" />
    </div>
  </div>
</template>

<script setup lang="ts">
import { useI18n } from '@/locales'
import { useAmount } from '@/composables'
import { SectionHeader } from '@/components/ui'

interface BudgetRow {
  id: string
  name: string
  period: string
  amount: number
  currency: string
  spent: number
  remaining: number
  percentageUsed: number
  isOverBudget: boolean
  status: 'over' | 'under'
}

const { t } = useI18n()
const { format } = useAmount()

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

defineProps<{
  loading: boolean
  budgets: BudgetRow[]
}>()

defineEmits<{
  export: []
  edit: [id: string]
  delete: [row: BudgetRow]
}>()

function statusLabel(status: string): string {
  return BUDGET_STATUS_LABELS[status] ?? status
}

function formatCurrency(val: number): string {
  return format(val)
}
</script>

<style scoped>
@reference "tailwindcss";
.widget-card {
  @apply border rounded-xl overflow-hidden bg-[var(--bg-card)] border-[var(--border-primary)];
}
.widget-card :deep(.section-header) {
  @apply p-4 border-b mb-0 bg-[var(--bg-secondary)] border-[var(--border-primary)];
}
.widget-card :deep(.section-title) {
  @apply m-0;
}
.widget-content {
  @apply p-4;
}
.budget-table-container {
  @apply overflow-x-auto;
}
.budget-table {
  @apply w-full border-collapse;
  font-size: 0.8125rem;
}
.budget-table th {
  @apply text-left py-3 px-2 font-semibold border-b-2 whitespace-nowrap text-[var(--text-secondary)] border-[var(--border-primary)];
}
.budget-table td {
  @apply py-3 px-2 border-b whitespace-nowrap text-[var(--text-primary)] border-[var(--border-primary)];
}
.budget-table td.text-right {
  @apply text-right font-mono text-xs;
}
.budget-table td.negative {
  @apply text-[var(--error)];
}
.budget-table tbody tr {
  @apply hover:bg-[var(--bg-hover)];
}
.period-badge {
  @apply inline-block px-2 py-[0.125rem] rounded-full text-[0.6875rem] font-medium uppercase;
}
.period-badge.weekly { @apply bg-[var(--info-light)] text-[var(--info)]; }
.period-badge.monthly { @apply bg-[var(--accent-light)] text-[var(--accent)]; }
.period-badge.yearly { @apply bg-[var(--warning-light)] text-[var(--warning)]; }
.period-badge.one_time { @apply bg-[var(--text-muted)] text-[var(--text-secondary)]; }
.status-badge {
  @apply inline-block px-2 py-[0.125rem] rounded-full text-[0.6875rem] font-medium uppercase;
}
.status-badge.under { @apply bg-[var(--success-light)] text-[var(--success)]; }
.status-badge.over { @apply bg-[var(--error-light)] text-[var(--error)]; }
.icon-btn {
  @apply inline-flex items-center justify-center px-2 py-1 rounded-sm border font-medium text-xs no-underline hover:bg-[var(--bg-hover)] border-[var(--border-primary)] bg-[var(--bg-card)] text-[var(--text-primary)];
  margin-left: 0.25rem;
}
.icon-btn.edit { @apply text-[var(--accent)] border-[var(--accent-light)]; }
.icon-btn.delete { @apply text-[var(--error)] border-[var(--error-light)]; }
.btn-secondary {
  @apply inline-flex items-center gap-[0.375rem] border rounded-sm font-medium text-sm border-[var(--border-primary)] bg-[var(--bg-card)] text-[var(--text-primary)];
}
.skeleton-table-row { @apply h-10 animate-pulse bg-zinc-200 dark:bg-zinc-800 rounded; }
</style>
