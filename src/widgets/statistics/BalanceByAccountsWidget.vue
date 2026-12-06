<template>
  <div class="widget-card">
    <div class="widget-header">
      <h2>{{ t('balanceStatistics.accounts') }}</h2>
    </div>
    <div class="widget-content" v-if="!loading">
      <div class="chart-container" ref="accountsChartRef" />
      <div class="accounts-table-wrapper">
        <div class="accounts-table">
          <table>
            <thead>
              <tr>
                <th>{{ t('balanceStatistics.accountCol') }}</th>
                <th class="text-right">{{ t('balanceStatistics.openingBalance') }}</th>
                <th class="text-right">{{ t('balanceStatistics.closingBalance') }}</th>
                <th class="text-right">{{ t('balanceStatistics.netChange') }}</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="acc in filteredData" :key="acc.id">
                <td>
                  <div class="account-cell">
                    <span class="account-color" :style="{ backgroundColor: acc.color }" />
                    <span class="account-name">{{ acc.name }}</span>
                  </div>
                </td>
                <td class="text-right">{{ formatCurrency(acc.opening_balance, acc.currency) }}</td>
                <td class="text-right">{{ formatCurrency(acc.closing_balance, acc.currency) }}</td>
                <td class="text-right" :class="acc.net_change >= 0 ? 'text-success' : 'text-error'">
                  {{ acc.net_change >= 0 ? '+' : '' }}{{ formatCurrency(acc.net_change, acc.currency) }}
                </td>
              </tr>
              <tr class="total-row">
                <td><strong>{{ t('common.total') }}</strong></td>
                <td class="text-right"><strong>{{ formatCurrency(totalOpening) }}</strong></td>
                <td class="text-right"><strong>{{ formatCurrency(totalClosing) }}</strong></td>
                <td class="text-right" :class="totalNet >= 0 ? 'text-success' : 'text-error'">
                  <strong>{{ totalNet >= 0 ? '+' : '' }}{{ formatCurrency(totalNet) }}</strong>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
    <div v-else class="widget-content">
      <div class="skeleton skeleton-chart" />
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, watch, nextTick, computed, withDefaults, defineModel } from 'vue'
import * as echarts from 'echarts'
import type { AccountBalanceSummary } from '@/types/report'
import { useSettingsStore } from '@/stores/settings'
import { formatAmountForDisplay } from '@/utils/amountDisplay'
import { useI18n } from '@/locales'
import { applyFilter, type FilterModel } from '@/composables/useFilter'

const { t } = useI18n()
const settingsStore = useSettingsStore()

const props = withDefaults(defineProps<{
  loading: boolean
  data: AccountBalanceSummary[]
}>(), {
  data: () => [] as AccountBalanceSummary[]
})

const accountsChartRef = ref<HTMLElement>()
let accountsChart: echarts.ECharts | null = null
const filter = defineModel<FilterModel | null>('filter', { default: null })
const filteredData = computed(() => applyFilter(props.data, filter.value))

const totalOpening = computed(() => filteredData.value.reduce((sum, a) => sum + a.opening_balance, 0))
const totalClosing = computed(() => filteredData.value.reduce((sum, a) => sum + a.closing_balance, 0))
const totalNet = computed(() => filteredData.value.reduce((sum, a) => sum + a.net_change, 0))

function renderAccountsChart() {
  if (!accountsChartRef.value || !props.data || props.data.length === 0) return
  if (accountsChart) accountsChart.dispose()

  accountsChart = echarts.init(accountsChartRef.value)
  const names = props.data.map(d => d.name)
  const closing = props.data.map(d => d.closing_balance)
  const colors = props.data.map(d => d.color || '#4a90d9')

  accountsChart.setOption({
    tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } },
    grid: { left: 10, right: 20, top: 10, bottom: 30, containLabel: true },
    xAxis: { type: 'value', axisLabel: { formatter: (v: number) => formatCurrencyShort(v) } },
    yAxis: { type: 'category', data: names, axisLabel: { interval: 0 } },
    series: [
      {
        name: t('balanceStatistics.closingBalance'),
        type: 'bar',
        data: closing.map((v, i) => ({ value: v, itemStyle: { color: colors[i] } })),
        label: { show: true, position: 'right', formatter: (p: any) => formatCurrencyShort(p.value) },
      },
    ],
  })
}

function formatCurrency(val: number, currency: string = 'JPY'): string {
  if (settingsStore.isHideAmounts) {
    return formatAmountForDisplay(val, 'transfer')
  }
  return new Intl.NumberFormat('ja-JP', {
    style: 'currency',
    currency,
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(val)
}

function formatCurrencyShort(val: number): string {
  if (settingsStore.isHideAmounts) {
    return formatAmountForDisplay(val, 'transfer')
  }
  if (Math.abs(val) >= 1e8) return (val / 1e8).toFixed(1) + '億'
  if (Math.abs(val) >= 1e4) return (val / 1e4).toFixed(1) + '万'
  return val.toLocaleString('ja-JP')
}

watch(() => props.data, () => {
  nextTick(() => accountsChart?.resize())
}, { deep: true })

onMounted(() => {
  nextTick(() => {
    renderAccountsChart()
    accountsChart?.resize()
  })
  window.addEventListener('resize', () => accountsChart?.resize())
})
</script>

<style scoped>
@reference "tailwindcss";

.widget-card {
  @apply border rounded-xl overflow-hidden w-full max-w-full box-border bg-[var(--bg-card)] border-[var(--border-primary)] shadow-[var(--shadow)];
}
.widget-header {
  @apply flex items-center justify-between p-4 border-b bg-[var(--bg-secondary)] border-[var(--border-primary)];
}
.widget-header h2 {
  @apply text-lg font-semibold truncate text-[var(--text-primary)];
}
.account-name {
  @apply truncate;
}
.widget-content {
  @apply p-4 overflow-hidden w-full max-w-full box-border;
}
.chart-container {
  @apply w-full max-w-full h-[240px];
}
.accounts-table-wrapper {
  @apply mt-4 w-full overflow-x-auto;
}
.accounts-table {
  @apply w-full min-w-[280px];
}
.accounts-table table {
  @apply w-full text-sm whitespace-nowrap;
}
.accounts-table th {
  @apply text-left py-2 px-3 font-medium border-b text-[var(--text-secondary)] border-[var(--border-primary)];
}
.accounts-table td {
  @apply py-2 px-3 border-b border-[var(--border-primary)];
}
.accounts-table .total-row {
  @apply bg-[var(--bg-secondary)];
}
.accounts-table .text-right {
  @apply text-right;
}
.account-cell {
  @apply flex items-center gap-2;
}
.account-color {
  @apply w-3 h-3 rounded-full shrink-0;
}
.text-success {
  @apply text-[var(--success)];
}
.text-error {
  @apply text-[var(--error)];
}
</style>
