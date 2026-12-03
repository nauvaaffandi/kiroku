import { useSettingsStore } from '@/stores/settings'
import { findCurrency } from '@/definitions/data/currencies'

export function getCurrencySymbol(currency: string): string {
  return findCurrency(currency)?.symbol || currency
}

export function formatNumber(value: number, locale?: string): string {
  const settingsStore = useSettingsStore()
  if (settingsStore.isHideAmounts) return '••••'
  return new Intl.NumberFormat(locale || settingsStore.numberFormat).format(Math.abs(value))
}

export function formatAmountForDisplay(
  amount: number,
  type: 'income' | 'expense' | 'transfer',
  signOverride?: '+' | '-'
): string {
  const settingsStore = useSettingsStore()

  if (settingsStore.isHideAmounts) {
    const sign = signOverride || (type === 'income' ? '+' : type === 'expense' ? '−' : '')
    const symbol = getCurrencySymbol(settingsStore.baseCurrency)
    return `${sign}${symbol}••••`
  }

  const sign = signOverride || (type === 'income' ? '+' : type === 'expense' ? '−' : '')
  const symbol = getCurrencySymbol(settingsStore.baseCurrency)
  const formatted = formatNumber(amount)
  return `${sign}${symbol}${formatted}`
}