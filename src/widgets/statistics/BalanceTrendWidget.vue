<template>
  <div class="widget-card">
    <div class="widget-header">
      <h2>{{ t('balanceStatistics.trend') }}</h2>
      <select :value="interval" @change="$emit('update:interval', ($event.target as HTMLSelectElement).value)" class="interval-select">
        <option value="day">{{ t('balanceStatistics.intervalDay') }}</option>
        <option value="week">{{ t('balanceStatistics.intervalWeek') }}</option>
        <option value="month">{{ t('balanceStatistics.intervalMonth') }}</option>
      </select>
    </div>
    <div class="widget-content" v-if="!loading">
      <div class="chart-container" ref="trendChartRef" />
    </div>
    <div v-else class="widget-content">
      <div class="skeleton skeleton-chart" />
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, watch, nextTick, withDefaults, defineModel, computed } from 'vue'
import * as echarts from 'echarts'
import type { BalanceTrendPoint } from '@/types/report'
import { useSettingsStore } from '@/stores/settings'
import { formatAmountForDisplay } from '@/utils/amountDisplay'
import { useI18n } from '@/locales'
import { applyFilter, type FilterRange } from '@/composables/useFilter'

const { t } = useI18n()

const props = withDefaults(defineProps<{
  interval: string
  loading: boolean
  data: BalanceTrendPoint[]
}>(), {
  data: () => [] as BalanceTrendPoint[]
})

defineEmits<{
  'update:interval': [val: string]
}>()

const trendChartRef = ref<HTMLElement>()
let trendChart: echarts.ECharts | null = null
const settingsStore = useSettingsStore()
const filterRange = defineModel<FilterRange | null>('filterRange', { default: null })
const filteredData = computed(() => applyFilter(props.data, { dateRange: filterRange.value, accountId: null }))

function renderTrendChart() {
  if (!trendChartRef.value || filteredData.value.length === 0) return
  if (trendChart) trendChart.dispose()

  trendChart = echarts.init(trendChartRef.value)
  const periods = filteredData.value.map(d => d.period)
  const closing = filteredData.value.map(d => d.closing_balance)
  const net = filteredData.value.map(d => d.net_change)

  trendChart.setOption({
    tooltip: {
      trigger: 'axis',
      formatter: (params: any) => {
        const p = params[0]
        return `${p.name}<br/>${t('balanceStatistics.closingBalance')}: ${formatCurrency(p.value)}<br/>${t('balanceStatistics.netChange')}: ${p.value >= 0 ? '+' : ''}${formatCurrency(net[p.dataIndex])}`
      },
    },
    grid: { left: 40, right: 20, top: 10, bottom: 40, containLabel: true },
    xAxis: { type: 'category', data: periods, boundaryGap: false },
    yAxis: { type: 'value', axisLabel: { formatter: (v: number) => formatCurrencyShort(v) } },
    series: [
      {
        name: t('balanceStatistics.legendBalance'),
        type: 'line',
        data: closing,
        smooth: true,
        lineStyle: { color: '#4a90d9', width: 2 },
        areaStyle: { color: { type: 'linear', x: 0, y: 0, x2: 0, y2: 1, colorStops: [{ offset: 0, color: 'rgba(74,144,217,0.3)' }, { offset: 1, color: 'rgba(74,144,217,0)' }] } },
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
  nextTick(() => trendChart?.resize())
}, { deep: true })

onMounted(() => {
  nextTick(() => {
    renderTrendChart()
    trendChart?.resize()
  })
  window.addEventListener('resize', () => trendChart?.resize())
})
</script>

<style scoped>
@reference "tailwindcss";

.widget-card {
  @apply border rounded-xl overflow-hidden w-full max-w-full box-border bg-[var(--bg-card)] border-[var(--border-primary)] shadow-[var(--shadow)];
}
.widget-header {
  @apply flex items-center justify-between p-4 border-b flex-wrap gap-2 bg-[var(--bg-secondary)] border-[var(--border-primary)];
}
.widget-header h2 {
  @apply text-lg font-semibold truncate text-[var(--text-primary)];
}
.interval-select {
  @apply px-2 py-1 text-sm border rounded-sm border-[var(--border-primary)] bg-[var(--bg-card)] text-[var(--text-primary)];
}
.widget-content {
  @apply p-4 overflow-hidden w-full max-w-full box-border;
}
.chart-container {
  @apply w-full max-w-full h-[280px];
}
</style>
