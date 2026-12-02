<template>
  <div class="accounts-page">
    <header class="page-header">
      <div>
        <h1 class="page-title">{{ t('accounts.title') }}</h1>
        <p class="page-subtitle">{{ t('accounts.subtitle') }}</p>
      </div>
      <BaseButton @click="goToNew">
        <Plus :size="20" stroke-width="1.75" aria-hidden="true" />
        {{ t('accounts.addAccount') }}
      </BaseButton>
    </header>

    <EmptyState
      v-if="accounts.length === 0"
      :message="t('dashboard.noAccounts')"
      :action="t('accounts.addAccount')"
      @action="goToNew"
    >
      <template #icon>
        <svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
          <rect x="2" y="4" width="20" height="16" rx="2"></rect>
          <line x1="2" y1="10" x2="22" y2="10"></line>
        </svg>
      </template>
    </EmptyState>

    <div v-else class="account-list">
      <div
        v-for="account in accounts"
        :key="account.id"
        class="account-bar"
        @click="goToDetail(account.id)"
      >
        <div class="account-bar-icon" :style="{ backgroundColor: account.color }">
          <component :is="iconComponent(account.type)" class="bar-icon" />
        </div>
        <div class="account-bar-info">
          <p class="account-bar-name">{{ account.name }}</p>
          <p class="account-bar-meta">{{ typeLabel(account.type) }} · {{ account.currency }}</p>
        </div>
        <p class="account-bar-balance">{{ formatBalance(account.balance, account.currency) }}</p>
        <ArrowRight class="bar-arrow" aria-hidden="true" />
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { accountRepository } from '@/repository'
import { useRepositoryProxy } from '@/composables/useRepositoryProxy'
import { useI18n } from '@/locales'
import { useAmount } from '@/composables/useAmount'
import { getAccountIcon } from '@/definitions/map/account-icons'
import type { Account, AccountType } from '@/types'
import { BaseButton, EmptyState } from '@/components/ui'
import { Plus, ArrowRight } from '@lucide/vue'
import { useLogger } from '@/composables'

const logger = useLogger()

const acctRepo = useRepositoryProxy(accountRepository, 'account')
const { t } = useI18n()
const { format } = useAmount()

const router = useRouter()

const accounts = ref<Account[]>([])

const iconComponent = (type: AccountType) => getAccountIcon(type)

const typeLabel = (type: AccountType): string => {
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

const formatBalance = (balance: number, currency: string): string => {
  return format(balance, { currency })
}

const goToNew = () => {
  router.push('/accounts/new')
}

const goToDetail = (id: string) => {
  router.push(`/accounts/details/${id}`)
}

const fetchAccounts = async () => {
  logger.info('[AccountsView] fetching accounts')
  const rows = await acctRepo.findAll()
  accounts.value = rows.filter((a) => !a.archived)
}

onMounted(fetchAccounts)
</script>

<style scoped>
@reference "tailwindcss";

.accounts-page {
  @apply min-h-screen flex flex-col bg-[var(--bg-primary)];
}

.page-header {
  @apply flex justify-between items-start mb-6 gap-4 px-4;
}

.page-header svg,
.page-header [class*="lucide-icon"],
.page-header i {
  @apply mr-2;
}

.page-title {
  @apply text-[20px] font-semibold m-0 text-[var(--text-primary)];
}

.page-subtitle {
  @apply text-sm mt-1 mb-0 text-[var(--text-muted)];
}

.account-list {
  @apply flex flex-col gap-2 px-4;
}

.account-bar {
  @apply flex items-center gap-3 px-4 py-3 rounded-xl bg-[var(--bg-card)] border border-[var(--border-primary)] cursor-pointer transition-colors duration-150 hover:bg-[var(--bg-hover)];
}

.account-bar-icon {
  @apply w-10 h-10 rounded-lg flex items-center justify-center shrink-0;
}

.bar-icon {
  @apply w-5 h-5 text-white;
}

.account-bar-info {
  @apply flex-1 min-w-0;
}

.account-bar-name {
  @apply text-[var(--text-primary)] font-medium text-sm truncate m-0 leading-tight;
}

.account-bar-meta {
  @apply text-[var(--text-muted)] text-[0.75rem] m-0 leading-tight;
}

.account-bar-balance {
  @apply text-[var(--text-primary)] font-bold text-right tabular-nums text-sm whitespace-nowrap;
}

.bar-arrow {
  @apply w-4 h-4 text-[var(--text-muted)] shrink-0;
}
</style>
