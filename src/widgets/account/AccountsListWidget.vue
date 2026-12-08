<template>
  <div class="accounts-widget" aria-labelledby="accounts-heading">
    <SectionHeader :title="t('dashboard.accounts')">
      <template #action>
        <button class="view-all" @click="$emit('view-accounts')">{{ t('dashboard.viewAll') }}</button>
      </template>
    </SectionHeader>

    <div v-if="accounts.length === 0" class="accounts-empty">
      <p class="accounts-empty-text">{{ t('dashboard.noAccounts') }}</p>
      <button class="accounts-empty-link" @click="$emit('add-account')">{{ t('accounts.addAccount') }}</button>
    </div>

    <div v-else class="accounts-list">
      <div
        v-for="account in accounts"
        :key="account.id"
        class="account-bar"
        :class="{ 'is-archived': account.archived }"
        :style="accountBarStyle(account)"
        @click="goToAccount(account.id)"
      >
        <div class="account-row">
          <component :is="getAccountIcon(account.type as AccountType)" size="1rem" />
          <p class="account-name">{{ account.name }}</p>
        </div>
        <p class="account-balance">{{ formatAccountBalance(account.balance, account.currency) }}</p>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { useI18n } from '@/locales'
import { useAmount } from '@/composables'
import { SectionHeader } from '@/components/ui'
import { accountRepository } from '@/repository'
import { useRepositoryProxy } from '@/composables/useRepositoryProxy'
import { getAccountIcon } from '@/definitions/map/account-icons'
import type { AccountType } from '@/types/account'
import { useLogger } from '@/composables'
import { isDev } from '@/utils/env'

const logger = useLogger()

const { t } = useI18n()
const router = useRouter()
const acctRepo = useRepositoryProxy(accountRepository, 'account')
const { format } = useAmount()

const emit = defineEmits<{
  'view-accounts': []
  'add-account': []
}>()

const accounts = ref<any[]>([])

onMounted(async () => {
  accounts.value = await acctRepo.findAll()
  logger.info('[AccountsListWidget] reading accounts from repo', { accountCount: accounts.value.length })
})

const goToAccount = (id: string) => {
  router.push(`/accounts/details/${id}`)
}

const accountBarStyle = (account: any) => ({
  backgroundColor: account.color,
  color: accountTextColor(account.color)
})

const accountTextColor = (color: string): string => {
  const c = color.replace('#', '')
  const lum = (0.299 * parseInt(c.substring(0, 2), 16) + 0.587 * parseInt(c.substring(2, 4), 16) + 0.114 * parseInt(c.substring(4, 6), 16)) / 255
  return lum > 0.5 ? '#000' : '#fff'
}

const formatAccountBalance = (balance: number, currency: string): string => {
  const sign = balance < 0 ? '−' : ''
  const formatted = format(Math.abs(balance), { currency })
  if (isDev()) logger.trace('[Accounts] formatting balance', { balance, currency, formatted, sign })
  return `${sign}${formatted}`
}
</script>

<style scoped>
@reference "tailwindcss";

.accounts-widget {
  @apply rounded-[14px] border p-6 mb-6 bg-[var(--bg-card)] border-[var(--border-primary)] text-[var(--text-primary)];
}
.view-all {
  @apply text-xs font-medium no-underline text-[var(--accent)] hover:text-[var(--accent-hover)] hover:underline;
}
.accounts-empty {
  @apply text-center py-8;
}
.accounts-empty-text {
  @apply text-sm mb-4 m-0 text-[var(--text-muted)];
}
.accounts-empty-link {
  @apply text-sm font-medium no-underline text-[var(--accent)] hover:text-[var(--accent-hover)] hover:underline;
}
.accounts-list {
  @apply grid grid-cols-2 gap-2;
}
.account-bar {
  @apply flex flex-col gap-0.5 py-1 px-2 rounded-[8px] cursor-pointer hover:bg-[var(--bg-hover)] border-b-0;
}
.account-bar.is-archived {
  @apply opacity-60;
}
.account-row {
  @apply flex items-center gap-1 min-w-0;
}
.account-name {
  @apply text-xs font-semibold text-[currentColor] m-0 leading-tight truncate;
}
.account-balance {
  @apply text-sm font-bold tabular-nums text-[currentColor] shrink-0 whitespace-nowrap m-0 mt-0.5;
}
</style>
