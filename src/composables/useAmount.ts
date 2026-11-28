import { useSettingsStore } from '@/stores/settings'
import { formatNumber, getCurrencySymbol } from '@/utils/amountDisplay'

export type AmountFormatOptions = {
  currency?: string
  type?: 'income' | 'expense' | 'transfer'
  signOverride?: '+' | '-'
  hide?: boolean
}

export function useAmount() {
  const settings = useSettingsStore()

  const format = (value: number, opts: AmountFormatOptions = {}): string => {
    const { currency, type = 'transfer', signOverride, hide } = opts
    const isHidden = hide ?? settings.isHideAmounts
    const symbol = getCurrencySymbol(currency ?? settings.baseCurrency)
    const sign = signOverride ?? (type === 'income' ? '+' : type === 'expense' ? '−' : '')

    if (isHidden) {
      return `${sign}${symbol}*****`
    }

    const formatted = formatNumber(value, settings.numberFormat)
    return `${sign}${symbol}${formatted}`
  }

  const symbol = (currency?: string): string =>
    getCurrencySymbol(currency ?? settings.baseCurrency)

  return {
    format,
    symbol,
    isHidden: settings.isHideAmounts
  }
}
