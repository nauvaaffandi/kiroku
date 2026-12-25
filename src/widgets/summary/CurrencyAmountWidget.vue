<template>
  <div class="currency-amount-widget" aria-labelledby="currency-amount-heading">
    <h2 id="currency-amount-heading" class="widget-heading">{{ t('dashboard.amountPerCurrency') }}</h2>
    <div class="currency-list">
      <div
        v-for="row in currencyRows"
        :key="row.currency"
        class="currency-row"
      >
        <span class="currency-code">{{ row.currency }}</span>
        <div class="amounts">
          <span class="currency-amount">{{ formatOwn(row.total, row.currency) }}</span>
          <span class="arrow">→</span>
          <span class="base-amount">{{ formatBase(row.totalInBase) }}</span>
        </div>
      </div>
      <div class="currency-row total">
        <span class="total-label">{{ t('dashboard.amountPerCurrencyTotal') }}</span>
        <div class="amounts">
          <span class="base-total">{{ formatBase(baseTotal) }}</span>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useI18n } from '@/locales'
import { useSettingsStore } from '@/stores/settings'
import { useAmount } from '@/composables'
import { accountRepository } from '@/repository'
import { useRepositoryProxy } from '@/composables/useRepositoryProxy'
import { useLogger } from '@/composables'
import { useExchangeRate } from '@/composables/useExchangeRate'

const logger = useLogger()
const { t } = useI18n()
const settingsStore = useSettingsStore()
const { format } = useAmount()
const acctRepo = useRepositoryProxy(accountRepository, 'account')
const exchangeRate = useExchangeRate()

const baseCurrency = computed(() => settingsStore.baseCurrency)

const accounts = ref<any[]>([])
const currencyRows = ref<{ currency: string; total: number; totalInBase: number }[]>([])
const baseTotal = ref(0)
const loading = ref(true)

onMounted(async () => {
  logger.info('[CurrencyAmountWidget] fetch accounts')
  accounts.value = await acctRepo.findAll()
  logger.info('[CurrencyAmountWidget] accounts loaded', { count: accounts.value.length })

  const byCurrency: Record<string, number> = {}
  for (const acc of accounts.value) {
    if (acc.archived) continue
    byCurrency[acc.currency] = (byCurrency[acc.currency] || 0) + acc.balance
  }

  const rows: { currency: string; total: number; totalInBase: number }[] = []
  let grandTotal = 0
  for (const [currency, total] of Object.entries(byCurrency)) {
    const totalInBase = await exchangeRate.convertToBase(total, currency)
    grandTotal += totalInBase
    rows.push({ currency, total, totalInBase })
  }

  currencyRows.value = rows
  baseTotal.value = grandTotal
  loading.value = false
  logger.info('[CurrencyAmountWidget] computed', {
    currencyCount: rows.length,
    baseTotal: grandTotal
  })
})

const formatOwn = (value: number, currency: string): string => {
  return format(value, { type: 'transfer', currency })
}

const formatBase = (value: number): string => {
  return format(value, { type: 'transfer', currency: baseCurrency.value })
}
</script>

<style scoped>
@reference "tailwindcss";

.currency-amount-widget {
  @apply rounded-[14px] border p-6 mb-6 bg-[var(--bg-card)] border-[var(--border-primary)] text-[var(--text-primary)] dark:bg-[var(--bg-card)] dark:border-[var(--border-primary)] dark:text-[var(--text-primary)];
}
.widget-heading {
  @apply text-xs font-medium m-0 block mb-4 text-[var(--text-muted)] dark:text-[var(--text-muted)];
}
.currency-list {
  @apply flex flex-col gap-0;
}
.currency-row {
  @apply flex flex-col sm:flex-row gap-2 justify-between items-start sm:items-center p-3 border-b border-[var(--border-primary)] dark:border-[var(--border-primary)] last:border-b-0;
}
.currency-code {
  @apply font-mono font-medium text-sm text-[var(--text-muted)] dark:text-[var(--text-muted)];
}
.amounts {
  @apply flex items-center gap-2;
}
.currency-amount,
.base-amount,
.base-total {
  @apply text-sm tabular-nums text-right text-[var(--text-primary)] dark:text-[var(--text-primary)];
}
.arrow {
  @apply text-[var(--text-muted)] dark:text-[var(--text-muted)];
}
.currency-row.total {
  @apply border-t-2 font-semibold bg-[var(--bg-secondary)] dark:bg-[var(--bg-secondary)] border-[var(--border-primary)] dark:border-[var(--border-primary)];
}
.total-label {
  @apply text-sm font-medium text-[var(--text-primary)] dark:text-[var(--text-primary)];
}
.base-total {
  @apply text-base font-semibold tabular-nums text-[var(--text-primary)] dark:text-[var(--text-primary)];
}
</style>
