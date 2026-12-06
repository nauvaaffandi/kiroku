import { ref, computed } from 'vue'
import type { Transaction } from '@/types'

export interface FilterRange {
  from: string
  to: string
}

export interface FilterModel {
  dateRange: FilterRange | null
  accountId: string | null
}

export function useFilter(initial: FilterModel = { dateRange: null, accountId: null }) {
  const filterRange = ref<FilterRange | null>(initial.dateRange ?? null)
  const filterAccount = ref<string | null>(initial.accountId ?? null)

  const setFilterRange = (range: FilterRange | null) => {
    filterRange.value = range
  }

  const setFilterAccount = (id: string | null) => {
    filterAccount.value = id
  }

  const filterTransactions = (transactions: Transaction[]) => {
    return applyFilter(transactions, { dateRange: filterRange.value, accountId: filterAccount.value })
  }

  const active = computed(() => filterRange.value !== null || filterAccount.value !== null)

  return {
    filterRange,
    filterAccount,
    setFilterRange,
    setFilterAccount,
    filterTransactions,
    active,
  }
}

function dateOf(item: any): string | undefined {
  return item.date_time ?? item.date ?? item.period
}

export function applyFilter<T>(items: T[], model: FilterModel | null): T[] {
  if (!model) return items
  const rows = items as Array<{ date_time?: string; date?: string; period?: string; from_account_id?: string | null; to_account_id?: string | null; id?: unknown }>
  let result = rows
  const range = model.dateRange
  if (range) {
    result = result.filter((t) => {
      const dt = dateOf(t)
      if (!dt) return false
      return dt >= range.from && dt <= range.to
    })
  }
  const account = model.accountId
  if (account) {
    result = result.filter((t) => t.from_account_id === account || t.to_account_id === account || ('id' in t && String(t.id) === account))
  }
  return result as T[]
}
