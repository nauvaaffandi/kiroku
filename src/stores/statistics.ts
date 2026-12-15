import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import dayjs from 'dayjs'
import { accountRepository } from '@/repository'
import { useLogger } from '@/composables/useLogger'
import type { Account } from '@/types'

export type DateRangeMode = 'preset' | 'relative' | 'custom'
export type PresetRange = '7d' | '30d' | '12w' | '6m' | '1y'
export type RelativePeriod = 'today' | 'week' | 'month' | 'year'

export interface StatisticsFilterState {
  mode: DateRangeMode
  preset: PresetRange | null
  relativePeriod: RelativePeriod | null
  relativeOffset: number
  customFrom: string | null
  customTo: string | null
  selectedAccounts: string[]
}

export interface StatisticsDateRange {
  from: string
  to: string
  mode: DateRangeMode
  preset?: PresetRange
}

const defaultFilter: StatisticsFilterState = {
  mode: 'preset',
  preset: '30d',
  relativePeriod: 'month',
  relativeOffset: 0,
  customFrom: null,
  customTo: null,
  selectedAccounts: [],
}

function presetStart(preset: PresetRange, now: dayjs.Dayjs): dayjs.Dayjs {
  switch (preset) {
    case '7d':
      return now.subtract(7, 'day')
    case '30d':
      return now.subtract(30, 'day')
    case '12w':
      return now.subtract(12, 'week')
    case '6m':
      return now.subtract(6, 'month')
    case '1y':
      return now.subtract(1, 'year')
  }
}

function relativeBounds(period: RelativePeriod, offset: number): { from: string; to: string } {
  const now = dayjs().startOf('day')
  let anchor: dayjs.Dayjs
  if (period === 'today') {
    anchor = now.startOf('day').add(offset, 'day')
  } else if (period === 'week') {
    anchor = now.startOf('week').add(offset, 'week')
  } else if (period === 'month') {
    anchor = now.startOf('month').add(offset, 'month')
  } else {
    anchor = now.startOf('year').add(offset, 'year')
  }
  const unit = period === 'today' ? 'day' : period
  return {
    from: anchor.startOf(unit).format('YYYY-MM-DD'),
    to: anchor.endOf(unit).format('YYYY-MM-DD'),
  }
}

export const useStatisticsStore = defineStore('statistics', () => {
  const filter = ref<StatisticsFilterState>({ ...defaultFilter })
  const accounts = ref<Account[]>([])
  const loading = ref(false)
  const log = useLogger()

  const dateRange = computed<StatisticsDateRange>(() => {
    const f = filter.value
    const now = dayjs().startOf('day')

    if (f.mode === 'preset' && f.preset) {
      const start = presetStart(f.preset, now)
      log.info('[StatisticsStore] dateRange computed', {
        mode: 'preset',
        preset: f.preset,
        from: start.format('YYYY-MM-DD'),
        to: now.format('YYYY-MM-DD'),
      })
      return {
        from: start.format('YYYY-MM-DD'),
        to: now.format('YYYY-MM-DD'),
        mode: 'preset',
        preset: f.preset,
      }
    }

    if (f.mode === 'relative') {
      const bounds = relativeBounds(f.relativePeriod ?? 'month', f.relativeOffset)
      log.info('[StatisticsStore] dateRange computed', {
        mode: 'relative',
        period: f.relativePeriod,
        offset: f.relativeOffset,
        from: bounds.from,
        to: bounds.to,
      })
      return { from: bounds.from, to: bounds.to, mode: 'relative' }
    }

    if (f.mode === 'custom' && f.customFrom && f.customTo) {
      log.info('[StatisticsStore] dateRange computed', {
        mode: 'custom',
        from: f.customFrom,
        to: f.customTo,
      })
      return { from: f.customFrom, to: f.customTo, mode: 'custom' }
    }

    const fallback = presetStart('30d', now)
    log.info('[StatisticsStore] dateRange computed fallback', {
      from: fallback.format('YYYY-MM-DD'),
      to: now.format('YYYY-MM-DD'),
    })
    return {
      from: fallback.format('YYYY-MM-DD'),
      to: now.format('YYYY-MM-DD'),
      mode: 'preset',
      preset: '30d',
    }
  })

  const isAllAccounts = computed(() => filter.value.selectedAccounts.length === 0)

  const selectedAccountNames = computed(() => {
    const selected = new Set(filter.value.selectedAccounts)
    return accounts.value
      .filter((acc) => selected.has(acc.id))
      .map((acc) => acc.name)
  })

  const fetchAccounts = async () => {
    log.info('[StatisticsStore] fetchAccounts start')
    loading.value = true
    try {
      const list = await accountRepository.findAll()
      const active = list.filter((acc) => !acc.archived)
      accounts.value = active
      log.info('[StatisticsStore] fetchAccounts success', { count: active.length })
    } catch (e) {
      log.error('[StatisticsStore] fetchAccounts error', e)
      accounts.value = []
    } finally {
      loading.value = false
    }
  }

  const setMode = (mode: DateRangeMode) => {
    log.info('[StatisticsStore] setMode', { mode })
    filter.value.mode = mode
  }

  const setPreset = (preset: PresetRange) => {
    log.info('[StatisticsStore] setPreset', { preset })
    filter.value.mode = 'preset'
    filter.value.preset = preset
  }

  const setRelativePeriod = (period: RelativePeriod) => {
    log.info('[StatisticsStore] setRelativePeriod', { period })
    filter.value.mode = 'relative'
    filter.value.relativePeriod = period
    filter.value.relativeOffset = 0
  }

  const navigateRelative = (delta: number) => {
    log.info('[StatisticsStore] navigateRelative', { delta })
    filter.value.mode = 'relative'
    filter.value.relativeOffset += delta
  }

  const setCustomRange = (from: string | null, to: string | null) => {
    log.info('[StatisticsStore] setCustomRange', { from, to })
    filter.value.mode = 'custom'
    filter.value.customFrom = from
    filter.value.customTo = to
  }

  const toggleAccount = (accountId: string) => {
    log.info('[StatisticsStore] toggleAccount', { accountId })
    const ids = [...filter.value.selectedAccounts]
    const index = ids.indexOf(accountId)
    if (index === -1) {
      ids.push(accountId)
    } else {
      ids.splice(index, 1)
    }
    filter.value.selectedAccounts = ids
  }

  const setSelectedAccounts = (accountIds: string[]) => {
    log.info('[StatisticsStore] setSelectedAccounts', { accountIds })
    filter.value.selectedAccounts = accountIds
  }

  const reset = () => {
    log.info('[StatisticsStore] reset')
    filter.value = { ...defaultFilter }
  }

  return {
    filter,
    accounts,
    loading,
    dateRange,
    isAllAccounts,
    selectedAccountNames,
    fetchAccounts,
    setMode,
    setPreset,
    setRelativePeriod,
    navigateRelative,
    setCustomRange,
    toggleAccount,
    setSelectedAccounts,
    reset,
  }
})
