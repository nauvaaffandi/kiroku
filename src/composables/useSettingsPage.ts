import { ref, computed, onMounted } from 'vue'
import { useSettingsStore } from '@/stores/settings'
import { useUIStore } from '@/stores/ui'
import { currencyRepository } from '@/repository'
import { useRepositoryProxy } from '@/composables/useRepositoryProxy'
import type { Theme, WeekStart } from '@/types'

export function useSettingsPage() {
  const settingsStore = useSettingsStore()
  const uiStore = useUIStore()
  const settings = computed(() => settingsStore.settings)

  const theme = computed<Theme>({
    get: () => settingsStore.theme,
    set: (val: Theme) => settingsStore.setSetting('theme', val)
  })

  const weekStartStr = computed<string>({
    get: () => String(settings.value.week_start ?? 1),
    set: (val: string) => settingsStore.setSetting('week_start', parseInt(val, 10) as WeekStart)
  })

  const newCurrencyCode = ref('')

  const totpButtonVariant = computed<'primary' | 'danger'>(() =>
    settingsStore.isTotpEnabled ? 'danger' : 'primary'
  )

  const currencyRepo = useRepositoryProxy(currencyRepository, 'currency')
  const currencies = ref<string[]>([])

  const fetchCurrencies = async () => {
    currencies.value = (await currencyRepo.findPicked()).map((c) => c.code)
  }

  const addCurrency = async (code: string): Promise<boolean> => {
    try {
      await currencyRepo.pick(code)
      await fetchCurrencies()
      return true
    } catch (e) {
      console.error('[useSettingsPage] addCurrency error', { code, error: e })
      return false
    }
  }

  const currencyOptions = computed(() => currencies.value.map(c => ({ value: c, label: c })))

  onMounted(() => {
    fetchCurrencies()
  })

  const themeOptions = [
    { value: 'system', label: 'System' },
    { value: 'light', label: 'Light' },
    { value: 'dark', label: 'Dark' }
  ]

  const dateFormatOptions = [
    { value: 'YYYY-MM-DD', label: 'YYYY-MM-DD' },
    { value: 'DD/MM/YYYY', label: 'DD/MM/YYYY' },
    { value: 'MM/DD/YYYY', label: 'MM/DD/YYYY' },
    { value: 'YYYY年M月D日', label: 'YYYY年M月D日 (Japanese)' }
  ]

  const numberFormatOptions = [
    { value: 'ja-JP', label: 'Japanese (1,234,567)' },
    { value: 'en-US', label: 'US English (1,234,567)' },
    { value: 'en-GB', label: 'UK English (1,234,567)' },
    { value: 'de-DE', label: 'German (1.234.567)' }
  ]

  const weekStartOptions = [
    { value: '0', label: 'Sunday' },
    { value: '1', label: 'Monday' },
    { value: '6', label: 'Saturday' }
  ]

  const handleAddCurrency = async () => {
    const code = newCurrencyCode.value.trim().toUpperCase()
    if (!code) return
    const success = await addCurrency(code)
    if (success) {
      uiStore.success(`Currency ${code} added`)
      newCurrencyCode.value = ''
    } else {
      uiStore.error('Failed to add currency')
    }
  }

  const onThemeChange = async (value: string) => settingsStore.setSetting('theme', value as Theme)

  const onWeekStartChange = async (value: string) => settingsStore.setSetting('week_start', parseInt(value, 10) as WeekStart)

  const saveSettings = async () => {
    await settingsStore.updateSettings(settings.value)
    uiStore.success('Settings saved')
  }

  return {
    settings, theme, weekStartStr, newCurrencyCode, totpButtonVariant, currencies,
    currencyOptions, themeOptions, dateFormatOptions, numberFormatOptions, weekStartOptions,
    handleAddCurrency, onThemeChange, onWeekStartChange, saveSettings
  }
}