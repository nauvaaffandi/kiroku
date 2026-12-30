<template>
  <section class="charts-section">
    <div class="chart-card">
      <h2 class="chart-title">{{ t('dashboard.spendingByCategory') }}</h2>
      <div class="chart-container" ref="spendingChart"></div>
    </div>
    <div class="chart-card">
      <h2 class="chart-title">{{ t('dashboard.monthlyTrend') }}</h2>
      <div class="chart-container" ref="trendChart"></div>
    </div>
  </section>
</template>

<script setup lang="ts">
import { ref, onMounted, onBeforeUnmount, computed, watch, defineModel, nextTick } from 'vue'
import { useI18n } from '@/locales'
import { transactionRepository, categoryRepository } from '@/repository'
import { useRepositoryProxy } from '@/composables/useRepositoryProxy'
import { applyFilter, type FilterModel } from '@/composables/useFilter'
import { useSettingsStore } from '@/stores/settings'
import { useCategoryName } from '@/utils/categoryName'
import { formatAmountForDisplay } from '@/utils/amountDisplay'
import * as echarts from 'echarts/core'
import { BarChart, LineChart } from 'echarts/charts'
import { TitleComponent, TooltipComponent, GridComponent, LegendComponent } from 'echarts/components'
import { CanvasRenderer } from 'echarts/renderers'
import { useLogger } from '@/composables'

const logger = useLogger()

echarts.use([BarChart, LineChart, TitleComponent, TooltipComponent, GridComponent, LegendComponent, CanvasRenderer])

const { t } = useI18n()
const { translate } = useCategoryName()
const txRepo = useRepositoryProxy(transactionRepository, 'transaction')
const catRepo = useRepositoryProxy(categoryRepository, 'category')
const settingsStore = useSettingsStore()

const spendingChart = ref<HTMLElement | null>(null)
const trendChart = ref<HTMLElement | null>(null)
let spendingChartInstance: echarts.ECharts | null = null
let trendChartInstance: echarts.ECharts | null = null
let initRetry = 0
const MAX_INIT_RETRY = 3

const categories = ref<any[]>([])
const transactions = ref<any[]>([])
const filter = defineModel<FilterModel | null>('filter', { default: null })
const filteredTransactions = computed(() => applyFilter(transactions.value, filter.value))

watch(
  () => [transactions.value, filter.value] as const,
  () => {
    if (spendingChartInstance || trendChartInstance) {
      spendingChartInstance?.dispose()
      trendChartInstance?.dispose()
      initCharts()
    }
  },
  { deep: true },
)

const numberFormat = computed(() => settingsStore.numberFormat)
const formatCurrency = (num: number) => {
  if (settingsStore.isHideAmounts) return formatAmountForDisplay(num, 'transfer')
  return new Intl.NumberFormat(numberFormat.value).format(Math.abs(num))
}

const prefersReducedMotion = (): boolean => {
  return window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches ?? false
}

const initCharts = () => {
  logger.info('[SpendingTrendCharts] initializing charts', {
    categoryCount: categories.value.length,
    transactionCount: transactions.value?.length
  })

  const reducedMotion = prefersReducedMotion()

  let spendingInitialized = false
  let trendInitialized = false

  if (spendingChart.value && categories.value.length > 0) {
    if (spendingChart.value.clientWidth > 0 && spendingChart.value.clientHeight > 0) {
      spendingChartInstance?.dispose()
      spendingChartInstance = echarts.init(spendingChart.value)
      const expenseCats = categories.value.slice(0, 8)
      const data = expenseCats.map(c => {
        const total = filteredTransactions.value.filter(t => t.category_id === c.id).reduce((sum, t) => sum + t.amount, 0)
        return { name: translate(c), value: total, color: c.color || getComputedStyle(document.documentElement).getPropertyValue('--text-muted').trim() }
      }).sort((a, b) => b.value - a.value)

      spendingChartInstance.setOption({
        animation: !reducedMotion,
        tooltip: {
          trigger: 'item',
          formatter: '{b}: ' + formatCurrency(0).replace('0', '{c}')
        },
        grid: { left: '3%', right: '4%', bottom: '3%', top: '5%', containLabel: true },
        xAxis: {
          type: 'value',
          axisLabel: { formatter: (val: number) => formatCurrency(val) },
          splitLine: { lineStyle: { color: 'var(--border-primary)' } }
        },
        yAxis: {
          type: 'category',
          data: data.map(d => d.name),
          inverse: true,
          axisLine: { lineStyle: { color: 'var(--border-primary)' } },
          axisLabel: { color: 'var(--text-secondary)' }
        },
        series: [{
          type: 'bar',
          data: data.map(d => ({ value: d.value, itemStyle: { color: d.color, borderRadius: [0, 2, 2, 0] } })),
          label: { show: true, position: 'right', formatter: (params: any) => formatCurrency(params.value), color: 'var(--text-muted)' }
        }]
      })
      spendingInitialized = true
    }
  } else {
    spendingInitialized = true
  }

  if (trendChart.value) {
    if (trendChart.value.clientWidth > 0 && trendChart.value.clientHeight > 0) {
      trendChartInstance?.dispose()
      trendChartInstance = echarts.init(trendChart.value)
      trendChartInstance.setOption({
        animation: !reducedMotion,
        tooltip: { trigger: 'axis' },
        grid: { left: '3%', right: '4%', bottom: '3%', top: '5%', containLabel: true },
        xAxis: {
          type: 'category',
          data: [],
          axisLine: { lineStyle: { color: 'var(--border-primary)' } },
          axisLabel: { color: 'var(--text-muted)' }
        },
        yAxis: {
          type: 'value',
          axisLine: { lineStyle: { color: 'var(--border-primary)' } },
          splitLine: { lineStyle: { color: 'var(--border-primary)' } }
        },
        series: []
      })
      trendInitialized = true
    }
  } else {
    trendInitialized = true
  }

  if ((!spendingInitialized || !trendInitialized) && initRetry < MAX_INIT_RETRY) {
    initRetry++
    requestAnimationFrame(initCharts)
  }
}

const handleResize = () => {
  spendingChartInstance?.resize()
  trendChartInstance?.resize()
}

onMounted(async () => {
  [categories.value, transactions.value] = await Promise.all([
    catRepo.findAll(),
    txRepo.findAll()
  ])
  await nextTick()
  initCharts()
  window.addEventListener('resize', handleResize)
})

onBeforeUnmount(() => {
  window.removeEventListener('resize', handleResize)
  spendingChartInstance?.dispose()
  trendChartInstance?.dispose()
})
</script>

<style scoped>
@reference "tailwindcss";

.charts-section {
  @apply flex flex-col gap-6 mb-6;
}

.chart-card {
  @apply rounded-[14px] border p-4 bg-[var(--bg-card)] border-[var(--border-primary)] text-[var(--text-primary)] dark:bg-[var(--bg-card)] dark:border-[var(--border-primary)] dark:text-[var(--text-primary)];
}

.chart-title {
  @apply text-sm font-semibold mb-3 text-[var(--text-primary)] dark:text-[var(--text-primary)];
}

.chart-container {
  @apply w-full h-[240px];
}
</style>
