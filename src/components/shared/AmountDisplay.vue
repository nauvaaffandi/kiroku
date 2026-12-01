<template>
  <span class="amount-cell" :class="{ 'amount-cell--hidden': isHidden }">
    <template v-if="isHidden">
      <span class="amount-symbol">{{ symbol }}</span><span class="amount-mask">*****</span>
    </template>
    <template v-else>
      <span class="amount-symbol">{{ symbol }}</span><span class="amount-value">{{ formatted }}</span>
    </template>
  </span>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useSettingsStore } from '@/stores/settings'
import { getCurrencySymbol } from '@/utils/amountDisplay'

const props = defineProps<{
  value: number
  currency?: string
  hide?: boolean
  type?: 'income' | 'expense' | 'transfer'
}>()

const settings = useSettingsStore()

const isHidden = computed(() => props.hide ?? settings.isHideAmounts)

const resolvedCurrency = computed(() => props.currency || settings.baseCurrency)

const symbol = computed(() => getCurrencySymbol(resolvedCurrency.value))

const formatted = computed(() => {
  if (isHidden.value) return ''
  return new Intl.NumberFormat(settings.numberFormat).format(Math.abs(props.value))
})
</script>

<style scoped>
@reference "tailwindcss";

.amount-cell {
  @apply inline-flex items-baseline gap-1 text-right tabular-nums font-mono text-[var(--text-primary)];
}

.amount-cell--hidden {
  @apply text-zinc-400 dark:text-zinc-500;
}

.amount-symbol {
  @apply text-[var(--text-secondary)];
}

.amount-value {
  @apply font-semibold;
}

.amount-mask {
  @apply font-semibold;
}
</style>
