import { ref, computed } from 'vue'
import { useSettingsStore } from '@/stores/settings'
import { useLogger } from '@/composables/useLogger'

const FRANKFURTER_BASE = 'https://api.frankfurter.app/latest'
const CACHE_TTL_MS = 60 * 60 * 1000 // 1 jam

interface RateState {
  rate: number | null // rate dari baseCurrency ke USD
  loading: boolean
  error: string | null
  lastFetched: number | null
}

const logger = useLogger()

const state = ref<RateState>({
  rate: null,
  loading: false,
  error: null,
  lastFetched: null
})

// Cache untuk rate from-currency -> USD (tiap currency tersimpan tersendiri)
const usdRateCache = ref<Record<string, { rate: number | null; lastFetched: number | null }>>({})

function isStale(lastFetched: number | null): boolean {
  if (!lastFetched) return true
  return Date.now() - lastFetched > CACHE_TTL_MS
}

async function fetchRateToUsd(from: string): Promise<number> {
  if (from === 'USD') return 1
  const cached = usdRateCache.value[from]
  if (cached && cached.rate !== null && !isStale(cached.lastFetched)) {
    return cached.rate
  }
  // Offline-first: exchange rate is optional; skip fetch when clearly offline.
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    logger.debug('Exchange rate fetch skipped: offline', { from })
    return 1
  }
  try {
    const res = await fetch(`${FRANKFURTER_BASE}?from=${from}&to=USD`)
    if (!res.ok) throw new Error(`Frankfurter API ${res.status}`)
    const data = await res.json()
    const usdRate = data.rates?.USD
    if (typeof usdRate !== 'number') throw new Error('USD rate not found')
    usdRateCache.value[from] = { rate: usdRate, lastFetched: Date.now() }
    return usdRate
  } catch (e: any) {
    logger.debug('Failed to fetch exchange rate:', e)
    return 1 // fallback 1:1 agar tidak crash UI
  }
}

export function useExchangeRate() {
  const settingsStore = useSettingsStore()
  const baseCurrency = computed(() => settingsStore.baseCurrency || 'USD')

  const rate = computed(() => state.value.rate)
  const loading = computed(() => state.value.loading)
  const error = computed(() => state.value.error)

  async function fetchRate(): Promise<number> {
    const base = baseCurrency.value
    state.value.loading = true
    state.value.error = null
    try {
      const usdRate = await fetchRateToUsd(base)
      state.value.rate = usdRate
      state.value.lastFetched = Date.now()
      return usdRate
    } catch (e: any) {
      const msg = e instanceof Error ? e.message : 'Unknown error'
      state.value.error = msg
      logger.warn('Failed to fetch exchange rate:', e)
      state.value.rate = 1
      return 1
    } finally {
      state.value.loading = false
    }
  }

  function toUsd(amount: number): number {
    return amount * (state.value.rate || 1)
  }

  /**
   * Konversi amount dalam currency tertentu ke base currency.
   * amount_in_base = amount * (rate_currency_to_USD / rate_base_to_USD)
   */
  async function convertToBase(amount: number, currency: string): Promise<number> {
    const base = baseCurrency.value
    if (currency === base) return amount
    const [rateCurrencyToUsd, rateBaseToUsd] = await Promise.all([
      fetchRateToUsd(currency),
      fetchRateToUsd(base)
    ])
    return amount * (rateCurrencyToUsd / rateBaseToUsd)
  }

  return { rate, loading, error, fetchRate, toUsd, convertToBase }
}
