<template>
  <div class="widget-card">
    <div class="widget-header">
      <h2>{{ t('outlook.balanceForecast') }}</h2>
      <div class="confidence-toggles">
        <label v-for="level in confidenceLevels" :key="level" class="toggle-label">
          <input 
            type="checkbox" 
            :value="level" 
            :checked="selectedConfidence.includes(level)"
            @change="toggleConfidence(level)"
          />
          <span :class="['confidence-badge', level]">{{ confidenceLabel(level) }}</span>
        </label>
      </div>
    </div>
    <div class="widget-content" v-if="!loading">
      <div class="chart-container" ref="chartRef" />
    </div>
    <div v-else class="widget-content">
      <div class="skeleton skeleton-chart" />
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, watch, nextTick, withDefaults, computed, defineModel } from 'vue'
import * as echarts from 'echarts'
import { useI18n } from '@/locales'
import { useSettingsStore } from '@/stores/settings'
import { formatAmountForDisplay } from '@/utils/amountDisplay'
import { applyFilter, type FilterRange } from '@/composables/useFilter'

interface ForecastPoint {
  date: string
  projected_balance: number
  confidence_level: string
}

const { t } = useI18n()

const confidenceLabel = (level: string): string => {
  const map: Record<string, string> = {
    high: t('outlook.high'),
    medium: t('outlook.medium'),
    low: t('outlook.low'),
  }
  return map[level] ?? level
}

const settingsStore = useSettingsStore()
const filterRange = defineModel<FilterRange | null>('filterRange', { default: null })

const props = withDefaults(defineProps<{
  loading: boolean
  data: ForecastPoint[]
  selectedConfidence: string[]
  confidenceLevels: string[]
}>(), {
  data: () => [] as ForecastPoint[]
})

const emit = defineEmits<{
  'update:selectedConfidence': [val: string[]]
}>()

const chartRef = ref<HTMLElement>()
let chart: echarts.ECharts | null = null
const filteredData = computed(() => applyFilter(props.data, { dateRange: filterRange.value, accountId: null }))

function renderChart() {
  if (!chartRef.value || filteredData.value.length === 0) return
  if (chart) chart.dispose()

  chart = echarts.init(chartRef.value)
  const dates = filteredData.value.map(d => d.date)
  const balances = filteredData.value.map(d => d.projected_balance)

  chart.setOption({
    tooltip: {
      trigger: 'axis',
      formatter: (params: any) => {
        const p = params[0]
        return `${p.name}<br/>${t('outlook.projectedBalance')}: ${formatCurrencyShort(p.value)}`
      },
    },
    grid: { left: 40, right: 20, top: 10, bottom: 40 },
    xAxis: { type: 'category', data: dates, boundaryGap: false },
    yAxis: { type: 'value', axisLabel: { formatter: (v: number) => formatCurrencyShort(v) } },
    series: [
      {
        name: t('outlook.projectedBalance'),
        type: 'line',
        data: balances,
        smooth: true,
        lineStyle: { color: '#4a90d9', width: 2 },
        areaStyle: { color: { type: 'linear', x: 0, y: 0, x2: 0, y2: 1, colorStops: [{ offset: 0, color: 'rgba(74,144,217,0.2)' }, { offset: 1, color: 'rgba(74,144,217,0)' }] } },
      },
    ],
  })
}

function formatCurrencyShort(val: number): string {
  if (settingsStore.isHideAmounts) return formatAmountForDisplay(val, 'transfer')
  if (Math.abs(val) >= 1e8) return (val / 1e8).toFixed(1) + '億'
  if (Math.abs(val) >= 1e4) return (val / 1e4).toFixed(1) + '万'
  return val.toLocaleString('ja-JP')
}

function toggleConfidence(level: string) {
  const current = [...props.selectedConfidence]
  const index = current.indexOf(level)
  if (index >= 0) {
    current.splice(index, 1)
  } else {
    current.push(level)
  }
  emit('update:selectedConfidence', current)
}

watch(() => [props.data, filterRange.value], () => {
  nextTick(() => renderChart())
}, { deep: true })
</script>

<style scoped>
@reference "tailwindcss";

.widget-card {
  @apply border rounded-xl overflow-hidden bg-[var(--bg-card)] border-[var(--border-primary)] shadow-[var(--shadow)];
}
.widget-header {
  @apply flex items-center justify-between p-4 border-b bg-[var(--bg-secondary)] border-[var(--border-primary)];
}
.widget-header h2 {
  @apply text-lg font-semibold text-[var(--text-primary)];
}
.confidence-toggles {
  @apply flex gap-2;
}
.toggle-label {
  @apply flex items-center gap-1 cursor-pointer;
}
.toggle-label input[type="checkbox"] {
  @apply accent-[var(--accent)];
}
.confidence-badge {
  @apply px-2 py-[0.125rem] text-xs rounded-full font-medium;
}
.confidence-badge.high {
  @apply bg-[var(--success-light)] text-[var(--success)];
}
.confidence-badge.medium {
  @apply bg-[var(--warning-light)] text-[var(--warning)];
}
.confidence-badge.low {
  @apply bg-[var(--error-light)] text-[var(--error)];
}
.widget-content {
  @apply p-4;
}
.chart-container {
  @apply w-full h-[300px];
}
</style>
