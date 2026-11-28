<template>
  <div class="reports-page">
    <header class="reports-header">
      <h1 class="reports-title">{{ t('reports.title') }}</h1>
      <div class="toolbar">
        <select v-model="selectedCurrency" @change="fetchSpending" class="currency-select">
          <option v-for="c of currencies" :key="c" :value="c">{{ c }}</option>
        </select>
        <button @click="exportCSV" class="export-btn" :aria-label="t('reports.exportCsv')">
          <Download :size="18" stroke-width="1.75" aria-hidden="true" />
          {{ t('reports.exportCsv') }}
        </button>
        <button @click="exportExcel" class="export-btn" :aria-label="t('reports.exportExcel')">
          <FileText :size="18" stroke-width="1.75" aria-hidden="true" />
          {{ t('reports.exportExcel') }}
        </button>
      </div>
    </header>

    <div class="reports-body">
      <ReportsSidebar
        :spending-params="spendingParams"
        :trend-params="trendParams"
        :accounts="accounts"
        @spending="fetchSpending"
        @trend="fetchTrend"
      />
      <main class="reports-main">
        <div class="tab-panel">
          <div class="tab-bar">
            <button :class="['tab-btn', { 'tab-btn--active': activeTab === 'spending' }]" @click="activeTab = 'spending'">{{ t('reports.spendingReport') }}</button>
            <button :class="['tab-btn', { 'tab-btn--active': activeTab === 'trend' }]" @click="activeTab = 'trend'">{{ t('reports.trendReport') }}</button>
            <button :class="['tab-btn', { 'tab-btn--active': activeTab === 'cashflow' }]" @click="activeTab = 'cashflow'">{{ t('reports.cashflowTable.title') }}</button>
          </div>
          <div v-if="activeTab === 'spending'" class="tab-content">
            <ReportsSpendingPanel
              :period="spendingParams.period"
              :groups="spendingReport.groups"
              :total-amount="totalAmount"
              :format-display-number="formatDisplayNumber"
            />
          </div>
          <div v-if="activeTab === 'trend'" class="tab-content">
            <ReportsTrendPanel :series="trendReport.series" />
          </div>
          <div v-if="activeTab === 'cashflow'" class="tab-content">
            <CashflowTable :date-from="spendingParams.date_from" :date-to="spendingParams.date_to" />
          </div>
        </div>
      </main>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useI18n } from '@/locales'
import { transactionRepository, categoryRepository, accountRepository, currencyRepository } from '@/repository'
import { useRepositoryProxy } from '@/composables/useRepositoryProxy'
import { useUIStore } from '@/stores/ui'
import { useSettingsStore } from '@/stores/settings'
import { formatAmountForDisplay, formatNumber as formatBaseNumber } from '@/utils/amountDisplay'
import { exportToExcel } from '@/utils/exportExcel'
import * as echarts from 'echarts/core'
import { BarChart, LineChart } from 'echarts/charts'
import { TitleComponent, TooltipComponent, GridComponent, LegendComponent } from 'echarts/components'
import { CanvasRenderer } from 'echarts/renderers'
import { ReportsSidebar, ReportsSpendingPanel, ReportsTrendPanel } from '@/widgets/reports'
import CashflowTable from '@/components/charts/CashflowTable.vue'
import { Download, FileText } from '@lucide/vue'

echarts.use([BarChart, LineChart, TitleComponent, TooltipComponent, GridComponent, LegendComponent, CanvasRenderer])

const { t } = useI18n()
const activeTab = ref('spending')

const uiStore = useUIStore()
const settingsStore = useSettingsStore()
const txRepo = useRepositoryProxy(transactionRepository, 'transaction')
const catRepo = useRepositoryProxy(categoryRepository, 'category')
const acctRepo = useRepositoryProxy(accountRepository, 'account')
const currencyRepo = useRepositoryProxy(currencyRepository, 'currency')
const currencies = ref<string[]>([])

const loading = ref(false)
const spendingChart = ref<HTMLElement | null>(null)
const trendChart = ref<HTMLElement | null>(null)
let spendingChartInstance: echarts.ECharts | null = null
let trendChartInstance: echarts.ECharts | null = null

const spendingParams = ref({
  period: 'this_month', group_by: 'category', account_id: '', date_from: '', date_to: ''
})
const trendParams = ref({ months: '12', account_id: '', category_id: '' })
const selectedCurrency = ref(settingsStore.baseCurrency)
const spendingReport = ref({ period: '', groups: [] as any[] })
const trendReport = ref({ series: [] as any[] })
const totalAmount = computed(() => (spendingReport.value.groups ?? []).reduce((sum, g) => sum + g.amount, 0))
const accounts = ref<any[]>([])

const formatDisplayNumber = (num: number, type?: 'income' | 'expense' | 'transfer') => {
  if (settingsStore.isHideAmounts) {
    if (type) return formatAmountForDisplay(num, type)
    const symbol = formatBaseNumber(0).replace(/\d/g, '')
    return `${symbol}*****`
  }
  return formatBaseNumber(num)
}

const getSpending = async (params: Record<string, string>): Promise<any> => {
  loading.value = true
  try {
    const all = await txRepo.findAll()
    const categories = await catRepo.findAll()
    const byCategory = new Map<string, { category_name: string; category_icon: string; category_color: string; amount: number; count: number }>()
    let totalExpense = 0
    let totalIncome = 0
    for (const t of all) {
      if (t.type === 'income') totalIncome += t.amount
      if (t.type !== 'expense') continue
      const catId = t.category_id ?? 'uncategorized'
      const cat = categories.find((c) => c.id === catId)
      const entry = byCategory.get(catId) ?? {
        category_name: cat?.name ?? 'Uncategorized',
        category_icon: cat?.icon ?? '',
        category_color: cat?.color ?? '',
        amount: 0, count: 0
      }
      entry.amount += t.amount
      entry.count += 1
      byCategory.set(catId, entry)
      totalExpense += t.amount
    }
    const groups = [...byCategory.entries()].map(([category_id, entry]) => ({
      category_id, ...entry,
      percentage: totalExpense ? (entry.amount / totalExpense) * 100 : 0,
      children: []
    }))
    return { period: params.period ?? '', groups, total_income: totalIncome, total_expense: totalExpense, net: totalIncome - totalExpense }
  } catch (e) {
    console.error('Failed to compute spending report:', e)
    return { period: params.period, groups: [], total_income: 0, total_expense: 0, net: 0 }
  } finally {
    loading.value = false
  }
}

const getTrend = async (params: { months: number; account_id?: string; category_id?: string }): Promise<any> => {
  loading.value = true
  try {
    const all = await txRepo.findAll()
    const now = new Date()
    const months: string[] = []
    for (let i = params.months - 1; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1)
      months.push(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`)
    }
    const series = months.map((period) => {
      const inMonth = all.filter((t) => t.date_time.slice(0, 7) === period)
      const income = inMonth.filter((t) => t.type === 'income').reduce((s, t) => s + t.amount, 0)
      const expense = inMonth.filter((t) => t.type === 'expense').reduce((s, t) => s + t.amount, 0)
      return { period, income, expense, net: income - expense }
    })
    return { series }
  } catch (e) {
    console.error('Failed to compute trend report:', e)
    return { series: [] }
  } finally {
    loading.value = false
  }
}

const updateSpendingChart = () => {
  if (!spendingChart.value) return
  if (spendingChartInstance) spendingChartInstance.dispose()
  spendingChartInstance = echarts.init(spendingChart.value)
  const data = (spendingReport.value.groups ?? []).slice(0, 10).reverse()
  spendingChartInstance.setOption({
    title: { text: 'Top Categories', left: 'center', textStyle: { fontSize: 13, color: 'inherit' } },
    tooltip: { trigger: 'item', formatter: '{b}: ¥{c} ({d}%)' },
    grid: { left: '3%', right: '4%', bottom: '3%', containLabel: true },
    xAxis: { type: 'value', axisLabel: { formatter: '¥{value}' } },
    yAxis: { type: 'category', data: data.map(d => d.name), inverse: true },
    series: [{ type: 'bar', data: data.map(d => ({ value: d.amount, itemStyle: { color: d.color } })), label: { show: true, position: 'right', formatter: '¥{c}' } }]
  })
}

const updateTrendChart = () => {
  if (!trendChart.value) return
  if (trendChartInstance) trendChartInstance.dispose()
  trendChartInstance = echarts.init(trendChart.value)
  const data = trendReport.value.series
  trendChartInstance.setOption({
    title: { text: 'Monthly Income vs Expense', left: 'center', textStyle: { fontSize: 13, color: 'inherit' } },
    tooltip: { trigger: 'axis' },
    legend: { data: ['Income', 'Expense', 'Net'], bottom: 0, textStyle: { fontSize: 11 } },
    grid: { left: '3%', right: '4%', bottom: '15%', containLabel: true },
    xAxis: { type: 'category', data: data.map(d => d.month) },
    yAxis: { type: 'value', axisLabel: { formatter: '¥{value}' } },
    series: [
      { name: 'Income', type: 'line', data: data.map(d => d.income), smooth: true, itemStyle: { color: '#28a745' } },
      { name: 'Expense', type: 'line', data: data.map(d => d.expense), smooth: true, itemStyle: { color: '#dc3545' } },
      { name: 'Net', type: 'line', data: data.map(d => d.net), smooth: true, itemStyle: { color: '#4a90d9' } }
    ]
  })
}

const fetchSpending = async () => {
  spendingReport.value = await getSpending(spendingParams.value)
  updateSpendingChart()
}

const fetchTrend = async () => {
  trendReport.value = await getTrend({ months: parseInt(trendParams.value.months) })
  updateTrendChart()
}

const exportCSV = async () => {
  try {
    const groups = Array.isArray(spendingReport.value.groups) ? spendingReport.value.groups : []
    const headers = ['Category', 'Amount', 'Count', '%']
    const sum = groups.reduce((s: number, g: any) => s + (g.amount || 0), 0)
    const rows = groups.map((g: any) => [
      g.name || '', g.amount || 0, g.count || 0,
      sum > 0 ? (((g.amount || 0) / sum) * 100).toFixed(1) + '%' : '0%'
    ])
    const csv = [headers.join(','), ...rows.map(r => r.join(','))].join('\n')
    const url = window.URL.createObjectURL(new Blob([csv], { type: 'text/csv' }))
    const link = document.createElement('a')
    link.href = url
    link.setAttribute('download', `spending-report-${spendingParams.value.period}-${new Date().toISOString().split('T')[0]}.csv`)
    document.body.appendChild(link)
    link.click()
    link.remove()
    uiStore.success('CSV exported successfully')
  } catch (e) {
    uiStore.error('Failed to export CSV')
  }
}

const exportExcel = async () => {
  try {
    const params = { ...spendingParams.value, currency: selectedCurrency.value }
    const response = await getSpending(params)
    const groups = Array.isArray(response.groups) ? response.groups : []
    const headers = ['Category', 'Amount', 'Count', '%']
    const sum = groups.reduce((s: number, g: any) => s + (g.amount || 0), 0)
    const rows = groups.map((g: any) => [
      g.name || '', g.amount || 0, g.count || 0,
      sum > 0 ? (((g.amount || 0) / sum) * 100).toFixed(1) + '%' : '0%'
    ])
    exportToExcel(headers, rows, `spending-report-${spendingParams.value.period}-${new Date().toISOString().split('T')[0]}`)
    uiStore.success('Excel exported successfully')
  } catch (e) {
    uiStore.error('Failed to export Excel')
  }
}

const fetchCurrencies = async () => {
  currencies.value = (await currencyRepo.findPicked()).map((c) => c.code)
}

onMounted(async () => {
  await fetchCurrencies()
  accounts.value = await acctRepo.findAll()
  const now = new Date()
  spendingParams.value.date_to = now.toISOString().split('T')[0]
  const lastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1)
  spendingParams.value.date_from = lastMonth.toISOString().split('T')[0]
  await Promise.all([fetchSpending(), fetchTrend()])
  window.addEventListener('resize', () => {
    spendingChartInstance?.resize()
    trendChartInstance?.resize()
  })
})
</script>

<style scoped>
@reference "tailwindcss";

.reports-page { @apply min-h-screen flex flex-col pb-20 w-full; }

.reports-header { @apply p-4 border-b; background-color: var(--bg-card); border-color: var(--border-primary); }

.reports-title { @apply text-[20px] font-semibold text-[var(--text-primary)]; }

.toolbar { @apply flex flex-col sm:flex-row items-stretch sm:items-center gap-3 mt-3; }

.currency-select {
  @apply w-full sm:w-auto px-3 py-2 bg-[var(--bg-card)] border border-[var(--border-secondary)] rounded-[10px] text-sm text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)];
}

.export-btn {
  @apply flex items-center justify-center gap-2 px-4 py-2 bg-[var(--bg-tertiary)] border border-[var(--border-primary)] rounded-[10px] text-sm font-medium transition-colors duration-120 ease-out cursor-pointer border-none;
  color: var(--text-primary);
}

.export-btn:hover {
  @apply bg-[var(--bg-hover)];
}

.reports-body { @apply flex flex-col gap-4 p-4 flex-1; }

.reports-main { @apply flex flex-col gap-4; }

.tab-panel {
  @apply bg-[var(--bg-card)] border border-[var(--border-primary)] rounded-[14px] overflow-hidden;
}

.tab-bar { @apply flex border-b overflow-x-auto; border-color: var(--border-primary); }

.tab-btn { @apply flex-1 px-4 py-3 text-[0.75rem] font-medium whitespace-nowrap transition-colors duration-120 ease-out cursor-pointer border-b-2 border-transparent; color: var(--text-secondary); }

.tab-btn--active { @apply text-[var(--accent)] border-b-2 border-[var(--accent)] bg-[var(--accent-light)]; }

.tab-content { @apply p-4; }
</style>
