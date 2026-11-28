<template>
  <div class="dashboard-accounts" aria-labelledby="accounts-heading">
    <div class="accounts-header">
      <h2 id="accounts-heading" class="dashboard-heading">{{ t('dashboard.accounts') }}</h2>
      <button class="view-all" @click="$emit('view-accounts')">{{ t('dashboard.viewAll') }}</button>
    </div>

    <div v-if="accounts.length === 0" class="accounts-empty">
      <p class="accounts-empty-text">{{ t('dashboard.noAccounts') }}</p>
      <button class="accounts-empty-link" @click="$emit('add-account')">{{ t('accounts.addAccount') }}</button>
    </div>

    <div v-else class="accounts-list">
      <div
        v-for="account in accounts"
        :key="account.id"
        class="account-row"
        :class="{ 'is-archived': account.archived }"
      >
        <div class="account-info">
          <div class="account-dot" v-if="account.color" :style="{ backgroundColor: account.color }"></div>
          <div class="account-details">
            <span class="account-name">{{ account.name }}</span>
            <span class="account-type">{{ tAccountType(account.type) }}</span>
            <span v-if="account.archived" class="account-archived">{{ t('categories.filterArchived') }}</span>
          </div>
        </div>
        <div class="account-balance">
          <span class="account-amount">{{ formatAccountBalance(account.balance, account.currency) }}</span>
          <span class="account-currency">{{ account.currency }}</span>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useI18n } from '@/locales'
import { getCurrencySymbol } from '@/utils/amountDisplay'
import { accountRepository } from '@/repository'
import { useRepositoryProxy } from '@/composables/useRepositoryProxy'
import { useSettingsStore } from '@/stores/settings'

const { t } = useI18n()
const acctRepo = useRepositoryProxy(accountRepository, 'account')
const settingsStore = useSettingsStore()

const emit = defineEmits<{
  'view-accounts': []
  'add-account': []
}>()

const accounts = ref<any[]>([])

onMounted(async () => {
  accounts.value = await acctRepo.findAll()
  console.log('[DashboardAccounts] reading accounts from repo', { accountCount: accounts.value.length })
})

const isHideAmounts = computed(() => settingsStore.isHideAmounts)
const numberFormat = computed(() => settingsStore.numberFormat)
const formatAccountBalance = (balance: number, currency: string): string => {
  const symbol = getCurrencySymbol(currency)
  if (isHideAmounts.value) {
    const sign = balance < 0 ? '−' : ''
    if (import.meta.env.DEV) console.log('[DashboardAccounts] formatting balance (hidden)', { balance, currency, sign })
    return `${sign}${symbol}••••`
  }
  const formatted = new Intl.NumberFormat(numberFormat.value).format(Math.abs(balance))
  const sign = balance < 0 ? '−' : ''
  if (import.meta.env.DEV) console.log('[DashboardAccounts] formatting balance', { balance, currency, formatted, sign })
  return `${sign}${symbol}${formatted}`
}

const tAccountType = (type: string): string => {
  const keyMap: Record<string, string> = {
    checking: 'accounts.typeChecking',
    savings: 'accounts.typeSavings',
    credit: 'accounts.typeCredit',
    cash: 'accounts.typeCash',
    investment: 'accounts.typeInvestment',
    other: 'accounts.typeOther'
  }
  const key = keyMap[type]
  return key ? t(key) : type
}
</script>

<style scoped>
@reference "tailwindcss";

.dashboard-accounts {
  @apply rounded-[14px] border p-6 mb-6 bg-[var(--bg-card)] border-[var(--border-primary)] text-[var(--text-primary)];
}
.accounts-header {
  @apply flex items-center justify-between mb-4;
}
.view-all {
  @apply text-xs font-medium no-underline text-[var(--accent)];
}
.view-all:hover {
  @apply text-[var(--accent-hover)] underline;
}
.accounts-empty {
  @apply text-center py-8;
}
.accounts-empty-text {
  @apply text-sm mb-4 m-0 text-[var(--text-muted)];
}
.accounts-empty-link {
  @apply text-sm font-medium no-underline text-[var(--accent)];
}
.accounts-empty-link:hover {
  @apply text-[var(--accent-hover)] underline;
}
.accounts-list {
  @apply flex flex-col;
}
.account-row {
  @apply flex items-center py-3 gap-3;
  border-bottom: 1px solid var(--border-primary);
}
.account-row:last-child {
  border-bottom: none;
}
.account-row.is-archived {
  opacity: 0.6;
}
.account-info {
  @apply flex items-center gap-2 flex-1 min-w-0;
}
.account-dot {
  @apply w-2 h-2 rounded-full shrink-0;
}
.account-details {
  @apply flex flex-col min-w-0;
}
.account-name {
  @apply text-sm font-medium truncate text-[var(--text-primary)];
}
.account-type {
  @apply text-xs truncate text-[var(--text-muted)];
}
.account-archived {
  @apply text-[10px] font-medium ml-1 text-[var(--text-muted)];
}
.account-balance {
  @apply flex flex-col items-end shrink-0;
}
.account-amount {
  @apply text-sm font-semibold tabular-nums text-right text-[var(--text-primary)];
}
.account-currency {
  @apply text-xs text-[var(--text-muted)];
}
</style>
