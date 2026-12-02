<template>
  <div class="dashboard-summary" aria-labelledby="summary-heading">
    <h2 id="summary-heading" class="dashboard-heading">{{ t('dashboard.summary') }}</h2>
    <div class="summary-grid">
      <div class="summary-item">
        <p class="summary-label">{{ t('dashboard.monthlyIncome') }}</p>
        <p class="summary-value income">{{ formatIncome(monthlyIncome) }}</p>
      </div>
      <div class="summary-item">
        <p class="summary-label">{{ t('dashboard.monthlyExpense') }}</p>
        <p class="summary-value expense">{{ formatExpense(monthlyExpense) }}</p>
      </div>
      <div class="summary-item">
        <p class="summary-label">{{ t('dashboard.net') }}</p>
        <p class="summary-value" :class="netClass">{{ formatNet(monthlyNet) }}</p>
      </div>
      <div class="summary-item">
        <p class="summary-label">{{ t('dashboard.totalBalance') }}</p>
        <p class="summary-value balance">{{ formatBalance(totalBalance) }}</p>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useI18n } from '@/locales'
import { useSettingsStore } from '@/stores/settings'
import { useAmount } from '@/composables'
import { transactionRepository, accountRepository } from '@/repository'
import { useRepositoryProxy } from '@/composables/useRepositoryProxy'
import { useLogger } from '@/composables'

const logger = useLogger()

const { t } = useI18n()
const settingsStore = useSettingsStore()
const txRepo = useRepositoryProxy(transactionRepository, 'transaction')
const acctRepo = useRepositoryProxy(accountRepository, 'account')
const { format } = useAmount()

const baseCurrency = computed(() => settingsStore.baseCurrency)

const formatIncome = (value: number): string => {
  return format(value, { type: 'income', currency: baseCurrency.value })
}

const formatExpense = (value: number): string => {
  return format(value, { type: 'expense', currency: baseCurrency.value })
}

const formatNet = (value: number): string => {
  const sign = value >= 0 ? '+' : '-'
  return format(Math.abs(value), { type: 'transfer', currency: baseCurrency.value, signOverride: sign })
}

const formatBalance = (value: number): string => {
  const sign = value < 0 ? '-' : '+'
  return format(Math.abs(value), { type: 'transfer', currency: baseCurrency.value, signOverride: sign })
}

const transactions = ref<any[]>([])
const accounts = ref<any[]>([])

onMounted(async () => {
  [transactions.value, accounts.value] = await Promise.all([
    txRepo.findAll(),
    acctRepo.findAll()
  ])
  logger.info('[SummaryWidget] reading transactions and accounts from repo', {
    transactionCount: transactions.value.length,
    accountCount: accounts.value.length
  })
})

const monthlyIncome = computed(() => {
  const now = new Date()
  const start = new Date(now.getFullYear(), now.getMonth(), 1)
    return (transactions.value || []).filter(t => t.type === 'income' && new Date(t.date_time) >= start).reduce((sum, t) => sum + t.amount, 0)
})
const monthlyExpense = computed(() => {
  const now = new Date()
  const start = new Date(now.getFullYear(), now.getMonth(), 1)
    return (transactions.value || []).filter(t => t.type === 'expense' && new Date(t.date_time) >= start).reduce((sum, t) => sum + t.amount, 0)
})
const monthlyNet = computed(() => monthlyIncome.value - monthlyExpense.value)
if (import.meta.env.DEV) logger.trace('[SummaryWidget] computed monthly summary', { monthlyIncome: monthlyIncome.value, monthlyExpense: monthlyExpense.value, monthlyNet: monthlyNet.value })
const totalBalance = computed(() => (accounts.value || []).reduce((sum, account) => sum + account.balance, 0))
if (import.meta.env.DEV) logger.trace('[SummaryWidget] computed total balance', { totalBalance: totalBalance.value })
const netClass = computed(() => monthlyNet.value > 0 ? 'income' : monthlyNet.value < 0 ? 'expense' : 'neutral')
</script>

<style scoped>
@reference "tailwindcss";

.dashboard-summary {
  @apply rounded-[14px] border p-6 mb-6 bg-[var(--bg-card)] border-[var(--border-primary)] text-[var(--text-primary)];
}
.dashboard-heading {
  @apply text-xs font-medium m-0 block mb-4 text-[var(--text-muted)];
}
.summary-grid {
  @apply grid gap-4;
  grid-template-columns: repeat(2, 1fr);
}
.summary-item {
  @apply flex flex-col gap-1;
}
.summary-label {
  @apply text-xs font-medium m-0 block mb-0.5 text-[var(--text-muted)];
}
.summary-value {
  @apply text-[24px] font-semibold leading-tight m-0 tabular-nums text-right;
}
.summary-value.income {
  @apply text-[var(--success)];
}
.summary-value.expense,
.summary-value.balance {
  @apply text-[var(--text-primary)];
}
</style>
