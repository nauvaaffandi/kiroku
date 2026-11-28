import { ref, onMounted, computed, type Ref } from 'vue'
import { transactionRepository, categoryRepository, accountRepository } from '@/repository'
import { useRepositoryProxy } from '@/composables/useRepositoryProxy'
import { useUIStore } from '@/stores/ui'
import { useSettingsStore } from '@/stores/settings'
import { useCurrencies } from '@/composables/useCurrencies'
import { formatAmountForDisplay, formatNumber as formatBaseNumber } from '@/utils/amountDisplay'
import { exportToExcel } from '@/utils/exportExcel'
import * as echarts from 'echarts/core'
import { BarChart, LineChart } from 'echarts/charts'
import { TitleComponent, TooltipComponent, GridComponent, LegendComponent } from 'echarts/components'
import { CanvasRenderer } from 'echarts/renderers'

echarts.use([BarChart, LineChart, TitleComponent, TooltipComponent, GridComponent, LegendComponent, CanvasRenderer])

const txRepo = useRepositoryProxy(transactionRepository, 'transaction')
const catRepo = useRepositoryProxy(categoryRepository, 'category')
const acctRepo = useRepositoryProxy(accountRepository, 'account')

export function useReportsPage() {
  const uiStore = useUIStore()
  const settingsStore = useSettingsStore()
  const loading = ref(false)

  const spendingChart = ref<HTMLElement | null>(null)
  const trendChart = ref<HTMLElement | null>(null)
  let spendingChartInstance: echarts.ECharts | null = null
  let trendChartInstance: echarts.ECharts | null = null

  const spendingParams = ref({
    period: 'this_month', group_by: 'category', account_id: '', date_from: '', date_to: ''
  })
  const trendParams = ref({ months: '12', account_id: '', category_id: '' })
  const { currencies } = useCurrencies()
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

  onMounted(async () => {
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

  return {
    spendingParams, trendParams, accounts: accounts, spendingReport, trendReport,
    totalAmount, formatDisplayNumber, fetchSpending, fetchTrend, exportCSV, exportExcel,
    currencies, selectedCurrency, spendingChart, trendChart
  }
}

export type ReportsPage = ReturnType<typeof useReportsPage>
export type ChartRef = Ref<HTMLElement | null>
