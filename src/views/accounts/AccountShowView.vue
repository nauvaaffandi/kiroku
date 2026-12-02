<template>
  <div class="account-show-page">
    <header class="page-header">
      <button
        type="button"
        class="back-btn"
        @click="goBack"
        :aria-label="t('common.back')"
      >
        <ArrowLeft class="back-icon" aria-hidden="true" />
      </button>
      <div>
        <h1 class="page-title">{{ account?.name }}</h1>
        <p class="page-subtitle">{{ typeLabel(account?.type) }} · {{ account?.currency }}</p>
      </div>
    </header>

    <section class="account-info-card">
      <div class="account-icon" :style="{ backgroundColor: account?.color }">
        <component :is="iconComponent(account?.type)" class="info-icon" />
      </div>
      <div class="account-info-detail">
        <p class="account-name">{{ account?.name }}</p>
        <p class="account-balance">{{ formatBalance(account?.balance, account?.currency) }}</p>
        <p class="account-currency">{{ account?.currency }}</p>
      </div>
    </section>

    <section class="chart-section">
      <h2 class="section-title">{{ t('accounts.balance') }}</h2>
      <BalanceChart
        v-if="hasTransactions"
        :data="chartData"
        height="220px"
      />
      <EmptyState
        v-else
        :message="t('accounts.noTransactions')"
      >
        <template #icon>
          <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
            <line x1="18" y1="6" x2="6" y2="18"></line>
            <line x1="6" y1="6" x2="18" y2="18"></line>
          </svg>
        </template>
      </EmptyState>
    </section>

    <section v-if="hasTransactions" class="transactions-section">
      <div class="section-header-row">
        <h2 class="section-title">{{ t('accounts.lastTransactions') }}</h2>
      </div>
      <div class="transaction-list">
        <div
          v-for="tx in recentTransactions"
          :key="tx.id"
          class="transaction-bar"
          @click="goToEdit(tx.id)"
        >
          <div class="tx-main">
            <p class="tx-date">{{ formatDate(tx.date_time) }}</p>
            <p class="tx-note">{{ tx.note || tx.payee_payer || t('transactions.noTransactions') }}</p>
          </div>
          <p class="tx-amount">{{ formatSignedAmount(tx) }}</p>
          <ArrowRight class="tx-arrow" aria-hidden="true" />
        </div>
      </div>
    </section>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { accountRepository, transactionRepository } from '@/repository'
import { useRepositoryProxy } from '@/composables/useRepositoryProxy'
import { useI18n } from '@/locales'
import { useAmount } from '@/composables/useAmount'
import { getAccountIcon } from '@/definitions/map/account-icons'
import { useDateFormat } from '@/composables/useDateFormat'
import type { Account, AccountType, Transaction } from '@/types'
import { EmptyState } from '@/components/ui'
import BalanceChart from '@/components/charts/BalanceChart.vue'
import { ArrowLeft, ArrowRight } from '@lucide/vue'
import { useLogger } from '@/composables'

const logger = useLogger()

const acctRepo = useRepositoryProxy(accountRepository, 'account')
const txRepo = useRepositoryProxy(transactionRepository, 'transaction')
const { t } = useI18n()
const { format } = useAmount()
const { formatDate } = useDateFormat()

const router = useRouter()
const route = useRoute()

const account = ref<Account | null>(null)
const transactions = ref<Transaction[]>([])

const iconComponent = (type: AccountType | undefined) =>
  type ? getAccountIcon(type) : getAccountIcon('general')

const typeLabel = (type: AccountType | undefined): string => {
  if (!type) return ''
  const map: Record<AccountType, string> = {
    general: t('accounts.typeGeneral'),
    cash: t('accounts.typeCash'),
    'checking-account': t('accounts.typeCheckingAccount'),
    'credit-card': t('accounts.typeCreditCard'),
    'saving-account': t('accounts.typeSavingAccount'),
    bonus: t('accounts.typeBonus'),
    insurance: t('accounts.typeInsurance'),
    investment: t('accounts.typeInvestment'),
    loan: t('accounts.typeLoan'),
    mortgage: t('accounts.typeMortgage'),
    'account-with-overdraft': t('accounts.typeAccountWithOverdraft')
  }
  return map[type] ?? type
}

const formatBalance = (balance: number | undefined, currency: string | undefined): string => {
  if (balance === undefined || currency === undefined) return ''
  return format(balance, { currency })
}

const formatSignedAmount = (tx: Transaction): string => {
  const isInflow = tx.to_account_id === account.value?.id
  const sign = isInflow ? '+' : '−'
  return `${sign}${format(Math.abs(tx.amount), { currency: tx.currency })}`
}

const hasTransactions = computed(() => transactions.value.length > 0)

const recentTransactions = computed(() =>
  transactions.value
    .slice()
    .sort((a, b) => (a.date_time < b.date_time ? 1 : -1))
    .slice(0, 10)
)

const chartData = computed(() => {
  const acct = account.value
  if (!acct || transactions.value.length === 0) return []

  const sorted = [...transactions.value].sort(
    (a, b) => (a.date_time < b.date_time ? -1 : 1)
  )

  let balance = acct.balance
  const points: { date: string; balance: number }[] = []

  for (let i = sorted.length - 1; i >= 0; i--) {
    const tx = sorted[i]
    points.push({ date: tx.date_time, balance })
    if (tx.to_account_id === acct.id) balance -= tx.amount
    if (tx.from_account_id === acct.id) balance += tx.amount
  }

  return points.reverse()
})

const goBack = () => {
  router.back()
}

const goToEdit = (id: string) => {
  router.push(`/transactions/edit/${id}`)
}

const loadAccount = async () => {
  const id = route.params.id as string
  logger.info('[AccountShowView] loading account', { id })
  const acct = await acctRepo.findById(id)
  account.value = acct ?? null
}

const loadTransactions = async () => {
  logger.info('[AccountShowView] loading transactions')
  const all = await txRepo.findAll()
  const acctId = account.value?.id
  if (!acctId) {
    transactions.value = []
    return
  }
  transactions.value = all.filter(
    (tx) => tx.from_account_id === acctId || tx.to_account_id === acctId
  )
}

onMounted(async () => {
  await loadAccount()
  await loadTransactions()
})
</script>

<style scoped>
@reference "tailwindcss";

.account-show-page {
  @apply min-h-screen flex flex-col bg-[var(--bg-primary)];
}

.page-header {
  @apply flex justify-between items-start px-4 py-4 bg-[var(--bg-card)] border-b border-[var(--border-primary)];
}

.page-header svg,
.page-header [class*="lucide-icon"],
.page-header i {
  @apply mr-2;
}

.back-btn {
  @apply flex items-center justify-center rounded-lg bg-[var(--bg-hover)] text-[var(--text-primary)] shrink-0;
}

.back-icon {
  @apply w-5 h-5;
}

.page-title {
  @apply text-[20px] font-semibold m-0 text-[var(--text-primary)];
}

.page-subtitle {
  @apply text-sm mt-1 mb-0 text-[var(--text-muted)];
}

.account-info-card {
  @apply px-4 py-5;
}

.account-icon {
  @apply w-12 h-12 rounded-2xl flex items-center justify-center shrink-0;
}

.info-icon {
  @apply w-6 h-6 text-white;
}

.account-info-detail {
  @apply flex-1;
}

.account-name {
  @apply text-[var(--text-primary)] text-base font-semibold m-0 leading-tight;
}

.account-balance {
  @apply text-[var(--text-primary)] text-[1.5rem] font-bold m-0 tabular-nums;
}

.account-currency {
  @apply text-[var(--text-muted)] text-[0.8125rem] m-0;
}

.chart-section {
  @apply px-4 py-5;
}

.section-title {
  @apply text-[var(--text-primary)] font-semibold text-sm m-0 mb-3 uppercase tracking-wider text-[0.75rem];
}

.transactions-section {
  @apply px-4 pb-5;
}

.transaction-list {
  @apply flex flex-col gap-2;
}

.transaction-bar {
  @apply flex items-center justify-between gap-3 px-4 py-3 rounded-xl bg-[var(--bg-card)] border border-[var(--border-primary)] cursor-pointer transition-colors duration-150 hover:bg-[var(--bg-hover)];
}

.tx-main {
  @apply flex-1 min-w-0;
}

.tx-date {
  @apply text-[var(--text-muted)] text-[0.75rem] m-0 leading-tight;
}

.tx-note {
  @apply text-[var(--text-primary)] text-sm font-medium truncate m-0 leading-tight;
}

.tx-amount {
  @apply text-[var(--text-primary)] font-bold text-right tabular-nums text-sm whitespace-nowrap;
}

.tx-arrow {
  @apply w-4 h-4 text-[var(--text-muted)] shrink-0;
}
</style>
